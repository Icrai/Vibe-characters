import type { Character, Relationship, RelationshipType } from '@/data/types';
import { buildGraph, curveIndex, NODE_BASE_RADIUS } from '@/graph/build';

const character = (id: string, name: string): Character => ({
  id,
  projectId: 'p1',
  name,
  aliases: [],
  summary: '',
  notes: '',
  color: null,
  portraitUri: null,
  createdAt: 0,
  updatedAt: 0,
});

const relationship = (id: string, from: string, to: string, typeId = 't1', strength = 3): Relationship => ({
  id,
  projectId: 'p1',
  fromCharacterId: from,
  toCharacterId: to,
  typeId,
  strength,
  notes: '',
  createdAt: 0,
});

const types: RelationshipType[] = [
  { id: 't1', label: 'ally of', directed: false, color: '#94e2d5', builtIn: true },
  { id: 't2', label: 'mentor of', directed: true, color: '#89b4fa', builtIn: true },
];

const noFilters = {
  hiddenTypeIds: new Set<string>(),
  hiddenSetIds: new Set<string>(),
  isolateCharacterId: null,
};

const chars = [character('a', 'Ada'), character('b', 'Brann'), character('c', 'Cyra')];

describe('curveIndex', () => {
  it('fans parallel edges out symmetrically', () => {
    expect([0, 1, 2, 3, 4].map(curveIndex)).toEqual([0, 1, -1, 2, -2]);
  });
});

describe('buildGraph', () => {
  it('scales node radius with degree and marks directed edges', () => {
    const graph = buildGraph(
      chars,
      [relationship('r1', 'a', 'b'), relationship('r2', 'a', 'c', 't2')],
      [],
      [],
      types,
      [],
      noFilters,
    );
    const a = graph.nodes.find((n) => n.id === 'a');
    const c = graph.nodes.find((n) => n.id === 'c');
    expect(a && c && a.radius > c.radius).toBe(true);
    expect(c?.radius).toBeGreaterThan(NODE_BASE_RADIUS);
    expect(graph.edges.find((e) => e.typeId === 't2')?.directed).toBe(true);
  });

  it('gives parallel edges between the same pair distinct curves', () => {
    const graph = buildGraph(
      chars,
      [relationship('r1', 'a', 'b', 't1'), relationship('r2', 'b', 'a', 't2')],
      [],
      [],
      types,
      [],
      noFilters,
    );
    const curves = graph.edges.map((e) => e.curve);
    expect(new Set(curves).size).toBe(2);
  });

  it('hides edges of hidden relationship types', () => {
    const graph = buildGraph(
      chars,
      [relationship('r1', 'a', 'b', 't1'), relationship('r2', 'a', 'c', 't2')],
      [],
      [],
      types,
      [],
      { ...noFilters, hiddenTypeIds: new Set(['t1']) },
    );
    expect(graph.edges.map((e) => e.id)).toEqual(['r2']);
  });

  it('isolate keeps the character and direct connections only', () => {
    const graph = buildGraph(
      [...chars, character('d', 'Doru')],
      [relationship('r1', 'a', 'b'), relationship('r2', 'c', 'd')],
      [],
      [],
      types,
      [],
      { ...noFilters, isolateCharacterId: 'a' },
    );
    expect(graph.nodes.map((n) => n.id).sort()).toEqual(['a', 'b']);
    expect(graph.edges.map((e) => e.id)).toEqual(['r1']);
  });

  it('uses persisted positions and reports placement', () => {
    const graph = buildGraph(
      chars,
      [],
      [],
      [],
      types,
      [{ projectId: 'p1', characterId: 'a', x: 42, y: -7, pinned: true }],
      noFilters,
    );
    const a = graph.nodes.find((n) => n.id === 'a');
    expect(a).toMatchObject({ x: 42, y: -7, pinned: true, placed: true });
    expect(graph.nodes.find((n) => n.id === 'b')?.placed).toBe(false);
  });

  it('signature changes with data, not with positions', () => {
    const edges = [relationship('r1', 'a', 'b')];
    const g1 = buildGraph(chars, edges, [], [], types, [], noFilters);
    const g2 = buildGraph(chars, edges, [], [], types, [{ projectId: 'p1', characterId: 'a', x: 1, y: 2, pinned: false }], noFilters);
    const g3 = buildGraph(chars, [...edges, relationship('r2', 'b', 'c')], [], [], types, [], noFilters);
    expect(g1.signature).toBe(g2.signature);
    expect(g1.signature).not.toBe(g3.signature);
  });
});
