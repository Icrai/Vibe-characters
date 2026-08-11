import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { EmptyState } from '@/components/EmptyState';
import { GraphCanvas } from '@/components/graph/GraphCanvas';
import { GraphFilterBar } from '@/components/graph/GraphFilterBar';
import { GraphNodeSheet } from '@/components/graph/GraphNodeSheet';
import { buildGraph } from '@/graph/build';
import { computeFitTransform } from '@/graph/fit';
import { useGraphGestures, type HitNode } from '@/graph/useGraphGestures';
import { useGraphLayout } from '@/graph/useGraphLayout';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';
import { useSession } from '@/state/session';
import { colors, radius, spacing, type } from '@/theme/tokens';

export default function GraphScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { project, characters, relationships, links, open } = useProject();
  const { sets, archetypes, relationshipTypes, refresh: refreshLibrary } = useLibrary();
  const reducedMotionOverride = useSession((s) => s.reducedMotion);
  const systemReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionOverride || systemReducedMotion;

  useFocusEffect(
    useCallback(() => {
      if (id) open(id);
      refreshLibrary();
    }, [id, open, refreshLibrary]),
  );

  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [hiddenTypeIds, setHiddenTypeIds] = useState<ReadonlySet<string>>(new Set());
  const [hiddenSetIds, setHiddenSetIds] = useState<ReadonlySet<string>>(new Set());
  const [isolateId, setIsolateId] = useState<string | null>(null);
  const [egoId, setEgoId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);

  const { positions, simulating, commitDraggedNode, unpinNode, relayout } = useGraphLayout(
    id ?? '',
    reducedMotion,
  );

  const graph = useMemo(
    () =>
      buildGraph(characters, relationships, links, archetypes, relationshipTypes, positions, {
        hiddenTypeIds,
        hiddenSetIds,
        isolateCharacterId: isolateId,
      }),
    [characters, relationships, links, archetypes, relationshipTypes, positions, hiddenTypeIds, hiddenSetIds, isolateId],
  );

  const egoIds = useMemo(() => {
    if (!egoId) return null;
    const result = new Set([egoId]);
    for (const e of graph.edges) {
      if (e.fromId === egoId) result.add(e.toId);
      if (e.toId === egoId) result.add(e.fromId);
    }
    return result as ReadonlySet<string>;
  }, [egoId, graph.edges]);

  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const dragNodeIdShared = useSharedValue<string | null>(null);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const nodesShared = useSharedValue<HitNode[]>([]);

  useEffect(() => {
    nodesShared.value = graph.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, radius: n.radius }));
  }, [graph.nodes, nodesShared]);

  const fitToScreen = useCallback(
    (animate: boolean) => {
      const fit = computeFitTransform(graph.nodes, viewport.width, viewport.height);
      if (animate && !reducedMotion) {
        scale.value = withTiming(fit.scale, { duration: 300 });
        tx.value = withTiming(fit.tx, { duration: 300 });
        ty.value = withTiming(fit.ty, { duration: 300 });
      } else {
        scale.value = fit.scale;
        tx.value = fit.tx;
        ty.value = fit.ty;
      }
    },
    [graph.nodes, viewport, reducedMotion, scale, tx, ty],
  );

  // Fit once when the viewport is known and layout has something to show.
  const [didInitialFit, setDidInitialFit] = useState(false);
  useEffect(() => {
    if (didInitialFit || viewport.width === 0 || graph.nodes.length === 0 || simulating) return;
    fitToScreen(false);
    setDidInitialFit(true);
  }, [didInitialFit, viewport, graph.nodes.length, simulating, fitToScreen]);

  const gesture = useGraphGestures(scale, tx, ty, nodesShared, dragNodeIdShared, dragX, dragY, {
    onTapNode: (nodeId) => setSelectedId(nodeId),
    onLongPressNode: (nodeId) => setEgoId((current) => (current === nodeId ? null : nodeId)),
    onDoubleTap: () => fitToScreen(true),
    onNodeDragStart: (nodeId) => setDraggedNodeId(nodeId),
    onNodeDragEnd: (nodeId, x, y) => {
      setDraggedNodeId(null);
      commitDraggedNode(nodeId, x, y);
    },
  });

  const selected = characters.find((c) => c.id === selectedId) ?? null;
  const isolated = characters.find((c) => c.id === isolateId) ?? null;
  const selectedPinned = positions.some((p) => p.characterId === selectedId && p.pinned);

  if (characters.length < 2) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: project ? `${project.title} — Web` : 'Web' }} />
        <EmptyState
          title="Not enough characters"
          hint="The web needs at least two characters. Add them in the Cast screen, then wire a relationship."
        />
      </View>
    );
  }

  return (
    <View
      style={styles.container}
      onLayout={(e) => setViewport(e.nativeEvent.layout)}
    >
      <Stack.Screen options={{ title: project ? `${project.title} — Web` : 'Web' }} />
      <GestureDetector gesture={gesture}>
        <View style={styles.canvasWrap}>
          <GraphCanvas
            graph={graph}
            scale={scale}
            tx={tx}
            ty={ty}
            egoIds={egoIds}
            draggedNodeId={draggedNodeId}
            dragX={dragX}
            dragY={dragY}
          />
        </View>
      </GestureDetector>

      <GraphFilterBar
        types={relationshipTypes}
        sets={sets}
        hiddenTypeIds={hiddenTypeIds}
        hiddenSetIds={hiddenSetIds}
        isolated={isolated}
        onToggleType={(typeId) =>
          setHiddenTypeIds((prev) => {
            const next = new Set(prev);
            if (next.has(typeId)) next.delete(typeId);
            else next.add(typeId);
            return next;
          })
        }
        onToggleSet={(setId) =>
          setHiddenSetIds((prev) => {
            const next = new Set(prev);
            if (next.has(setId)) next.delete(setId);
            else next.add(setId);
            return next;
          })
        }
        onClearIsolate={() => setIsolateId(null)}
      />

      {simulating ? (
        <View style={styles.settling} pointerEvents="none">
          <Text style={styles.settlingText}>settling layout…</Text>
        </View>
      ) : null}

      <View style={styles.tools} pointerEvents="box-none">
        <Pressable onPress={() => fitToScreen(true)} accessibilityRole="button" accessibilityLabel="Fit graph to screen" style={styles.tool}>
          <Text style={styles.toolText}>Fit</Text>
        </Pressable>
        <Pressable onPress={relayout} accessibilityRole="button" accessibilityLabel="Re-run layout" style={styles.tool}>
          <Text style={styles.toolText}>Re-layout</Text>
        </Pressable>
        {egoId ? (
          <Pressable onPress={() => setEgoId(null)} accessibilityRole="button" accessibilityLabel="Exit ego view" style={styles.tool}>
            <Text style={styles.toolText}>Exit ego</Text>
          </Pressable>
        ) : null}
      </View>

      {selected ? (
        <GraphNodeSheet
          character={selected}
          pinned={selectedPinned}
          onOpenCharacter={() =>
            router.push({ pathname: '/character/[id]', params: { id: selected.id } })
          }
          onIsolate={() => {
            setIsolateId(selected.id);
            setSelectedId(null);
          }}
          onUnpin={() => unpinNode(selected.id)}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  canvasWrap: { flex: 1 },
  tools: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.xl,
    gap: spacing.sm,
    alignItems: 'flex-end',
  },
  tool: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  toolText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
  settling: {
    position: 'absolute',
    bottom: spacing.xl,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs + 2,
  },
  settlingText: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.xs },
});
