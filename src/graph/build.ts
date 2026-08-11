import { archetypesById, colorForCharacter } from '@/data/selectors';
import type {
  Archetype,
  Character,
  CharacterArchetype,
  NodePosition,
  Relationship,
  RelationshipType,
} from '@/data/types';
import type { Graph, GraphEdge, GraphNode } from '@/graph/types';

export interface GraphFilters {
  /** Relationship type ids currently hidden. */
  hiddenTypeIds: ReadonlySet<string>;
  /** Archetype set ids currently hidden (hides characters whose archetypes are all in hidden sets? No — see below). */
  hiddenSetIds: ReadonlySet<string>;
  /** When set, only this character and its direct connections are included. */
  isolateCharacterId: string | null;
}

export const NODE_BASE_RADIUS = 14;
export const NODE_RADIUS_PER_DEGREE = 1.6;
export const NODE_MAX_RADIUS = 30;

/**
 * Assemble the renderable graph from domain data.
 *
 * Filters: hiding a relationship type hides its edges; hiding an archetype
 * set hides characters whose primary archetype belongs to it (characters
 * with no primary are always shown); isolate keeps one character plus its
 * direct connections.
 */
export function buildGraph(
  characters: Character[],
  relationships: Relationship[],
  links: CharacterArchetype[],
  archetypes: Archetype[],
  types: RelationshipType[],
  positions: NodePosition[],
  filters: GraphFilters,
): Graph {
  const byId = archetypesById(archetypes);
  const typeById = new Map(types.map((t) => [t.id, t]));
  const positionByCharacter = new Map(positions.map((p) => [p.characterId, p]));

  let visible = characters;
  if (filters.hiddenSetIds.size > 0) {
    visible = visible.filter((c) => {
      const primary = links.find((l) => l.characterId === c.id && l.isPrimary);
      const setId = primary ? byId.get(primary.archetypeId)?.setId : undefined;
      return !setId || !filters.hiddenSetIds.has(setId);
    });
  }

  const visibleIds = new Set(visible.map((c) => c.id));
  let edges = relationships.filter(
    (r) =>
      visibleIds.has(r.fromCharacterId) &&
      visibleIds.has(r.toCharacterId) &&
      !filters.hiddenTypeIds.has(r.typeId),
  );

  if (filters.isolateCharacterId) {
    const keep = new Set([filters.isolateCharacterId]);
    for (const r of edges) {
      if (r.fromCharacterId === filters.isolateCharacterId) keep.add(r.toCharacterId);
      if (r.toCharacterId === filters.isolateCharacterId) keep.add(r.fromCharacterId);
    }
    visible = visible.filter((c) => keep.has(c.id));
    const keptIds = new Set(visible.map((c) => c.id));
    edges = edges.filter((r) => keptIds.has(r.fromCharacterId) && keptIds.has(r.toCharacterId));
  }

  const degree = new Map<string, number>();
  for (const r of edges) {
    degree.set(r.fromCharacterId, (degree.get(r.fromCharacterId) ?? 0) + 1);
    degree.set(r.toCharacterId, (degree.get(r.toCharacterId) ?? 0) + 1);
  }

  const nodes: GraphNode[] = visible.map((c, i) => {
    const persisted = positionByCharacter.get(c.id);
    // Fresh nodes start on a loose circle so the simulation has spread to work with.
    const angle = (i / Math.max(1, visible.length)) * Math.PI * 2;
    return {
      id: c.id,
      name: c.name,
      color: colorForCharacter(c, links, byId),
      radius: Math.min(
        NODE_MAX_RADIUS,
        NODE_BASE_RADIUS + (degree.get(c.id) ?? 0) * NODE_RADIUS_PER_DEGREE,
      ),
      x: persisted?.x ?? Math.cos(angle) * 160,
      y: persisted?.y ?? Math.sin(angle) * 160,
      pinned: persisted?.pinned ?? false,
      placed: persisted !== undefined,
    };
  });

  // Parallel edges between the same unordered pair fan out with distinct curves.
  const pairCounts = new Map<string, GraphEdge[]>();
  const graphEdges: GraphEdge[] = [];
  for (const r of edges) {
    const relType = typeById.get(r.typeId);
    if (!relType) continue;
    const pairKey =
      r.fromCharacterId < r.toCharacterId
        ? `${r.fromCharacterId}|${r.toCharacterId}`
        : `${r.toCharacterId}|${r.fromCharacterId}`;
    const siblings = pairCounts.get(pairKey) ?? [];
    const edge: GraphEdge = {
      id: r.id,
      fromId: r.fromCharacterId,
      toId: r.toCharacterId,
      typeId: r.typeId,
      color: relType.color,
      width: 1 + r.strength * 0.7,
      directed: relType.directed,
      curve: curveIndex(siblings.length),
    };
    siblings.push(edge);
    pairCounts.set(pairKey, siblings);
    graphEdges.push(edge);
  }

  const signature = [
    nodes
      .map((n) => n.id)
      .sort()
      .join(','),
    graphEdges
      .map((e) => e.id)
      .sort()
      .join(','),
  ].join('#');

  return { nodes, edges: graphEdges, signature };
}

/** 0, 1, -1, 2, -2, … so parallel edges fan out symmetrically. */
export function curveIndex(existingCount: number): number {
  if (existingCount === 0) return 0;
  const magnitude = Math.ceil(existingCount / 2);
  return existingCount % 2 === 1 ? magnitude : -magnitude;
}
