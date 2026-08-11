import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { NodePosition } from '@/data/types';
import { getRepos } from '@/db';
import { buildGraph } from '@/graph/build';
import { runLayout, type LayoutHandle } from '@/graph/layout';
import type { Graph } from '@/graph/types';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';

const EMPTY_FILTERS = {
  hiddenTypeIds: new Set<string>(),
  hiddenSetIds: new Set<string>(),
  isolateCharacterId: null,
};

interface GraphLayoutResult {
  /** Current node positions (world coordinates), updated as layout settles. */
  positions: NodePosition[];
  /** Unfiltered graph — the layout substrate. */
  fullGraph: Graph;
  /** True while the simulation is animating toward a settled state. */
  simulating: boolean;
  /** Persist a node position after a manual drag; pins the node. */
  commitDraggedNode: (characterId: string, x: number, y: number) => void;
  unpinNode: (characterId: string) => void;
  /** Explicit re-layout: forgets non-pinned positions and re-warms. */
  relayout: () => void;
}

/**
 * Owns the d3-force lifecycle for a project's graph: seeds from persisted
 * positions, re-warms only when the node/edge sets change (or on demand),
 * persists settled positions, and freezes otherwise.
 */
export function useGraphLayout(projectId: string, reducedMotion: boolean): GraphLayoutResult {
  const { characters, relationships, links } = useProject();
  const { archetypes, relationshipTypes } = useLibrary();

  const [positions, setPositions] = useState<NodePosition[]>(() =>
    getRepos().positions.listByProject(projectId),
  );
  const [simulating, setSimulating] = useState(false);
  const positionsRef = useRef(positions);
  positionsRef.current = positions;
  const handleRef = useRef<LayoutHandle | null>(null);

  useEffect(() => {
    setPositions(getRepos().positions.listByProject(projectId));
  }, [projectId]);

  const fullGraph = useMemo(
    () =>
      buildGraph(characters, relationships, links, archetypes, relationshipTypes, positions, EMPTY_FILTERS),
    [characters, relationships, links, archetypes, relationshipTypes, positions],
  );

  const sigKey = `graph-sig:${projectId}`;

  const toNodePositions = useCallback(
    (settled: Map<string, { x: number; y: number }>): NodePosition[] => {
      const pinnedIds = new Set(positionsRef.current.filter((p) => p.pinned).map((p) => p.characterId));
      return [...settled.entries()].map(([characterId, { x, y }]) => ({
        projectId,
        characterId,
        x,
        y,
        pinned: pinnedIds.has(characterId),
      }));
    },
    [projectId],
  );

  const startLayout = useCallback(
    (graph: Graph, animate: boolean) => {
      handleRef.current?.cancel();
      setSimulating(true);
      handleRef.current = runLayout(graph.nodes, graph.edges, animate, {
        onFrame: (frame) => setPositions(toNodePositions(frame)),
        onSettle: (settled) => {
          const final = toNodePositions(settled);
          setPositions(final);
          setSimulating(false);
          const repos = getRepos();
          repos.positions.saveAll(final);
          repos.kv.setItem(sigKey, graph.signature);
        },
      });
    },
    [sigKey, toNodePositions],
  );

  // Re-warm only when the node/edge sets change (data change) or nodes lack positions.
  useEffect(() => {
    if (fullGraph.nodes.length === 0) return;
    const stored = getRepos().kv.getItem(sigKey);
    const needsLayout = stored !== fullGraph.signature || fullGraph.nodes.some((n) => !n.placed);
    if (!needsLayout) return;
    startLayout(fullGraph, !reducedMotion);
    return () => handleRef.current?.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only on structural change
  }, [fullGraph.signature, projectId]);

  const commitDraggedNode = useCallback(
    (characterId: string, x: number, y: number) => {
      const next = positionsRef.current
        .filter((p) => p.characterId !== characterId)
        .concat([{ projectId, characterId, x, y, pinned: true }]);
      setPositions(next);
      getRepos().positions.saveAll(next);
    },
    [projectId],
  );

  const unpinNode = useCallback(
    (characterId: string) => {
      const next = positionsRef.current.map((p) =>
        p.characterId === characterId ? { ...p, pinned: false } : p,
      );
      setPositions(next);
      getRepos().positions.setPinned(projectId, characterId, false);
    },
    [projectId],
  );

  const relayout = useCallback(() => {
    const kept = positionsRef.current.filter((p) => p.pinned);
    getRepos().positions.clearForProject(projectId, true);
    const graph = buildGraph(
      characters,
      relationships,
      links,
      archetypes,
      relationshipTypes,
      kept,
      EMPTY_FILTERS,
    );
    setPositions(kept);
    startLayout(graph, !reducedMotion);
  }, [projectId, characters, relationships, links, archetypes, relationshipTypes, reducedMotion, startLayout]);

  return { positions, fullGraph, simulating, commitDraggedNode, unpinNode, relayout };
}
