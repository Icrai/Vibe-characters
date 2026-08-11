import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';

import type { GraphEdge, GraphNode } from '@/graph/types';

interface SimNode extends SimulationNodeDatum {
  id: string;
  radius: number;
}

export interface LayoutHandle {
  cancel: () => void;
}

export interface LayoutCallbacks {
  /** Called with fresh positions as the layout settles (throttled to frames). */
  onFrame: (positions: Map<string, { x: number; y: number }>) => void;
  /** Called once with final positions when the simulation has cooled. */
  onSettle: (positions: Map<string, { x: number; y: number }>) => void;
}

const TICKS_PER_FRAME = 3;

/**
 * Run link + charge + center + collision forces off the render loop.
 * Pinned nodes are fixed (fx/fy). When `animate` is false the simulation
 * runs to completion synchronously and only onSettle fires — used for
 * reduced motion and for already-settled layouts needing a nudge.
 */
export function runLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  animate: boolean,
  callbacks: LayoutCallbacks,
): LayoutHandle {
  const simNodes: SimNode[] = nodes.map((n) => ({
    id: n.id,
    radius: n.radius,
    x: n.x,
    y: n.y,
    fx: n.pinned ? n.x : undefined,
    fy: n.pinned ? n.y : undefined,
  }));
  const nodeById = new Map(simNodes.map((n) => [n.id, n]));
  const simLinks: SimulationLinkDatum<SimNode>[] = edges
    .filter((e) => nodeById.has(e.fromId) && nodeById.has(e.toId))
    .map((e) => ({ source: e.fromId, target: e.toId }));

  const simulation = forceSimulation(simNodes)
    .force('link', forceLink<SimNode, SimulationLinkDatum<SimNode>>(simLinks).id((n) => n.id).distance(110).strength(0.5))
    .force('charge', forceManyBody().strength(-220))
    .force('center', forceCenter(0, 0))
    .force('collide', forceCollide<SimNode>().radius((n) => n.radius + 6))
    .stop();

  const snapshot = (): Map<string, { x: number; y: number }> =>
    new Map(simNodes.map((n) => [n.id, { x: n.x ?? 0, y: n.y ?? 0 }]));

  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const settleNow = () => {
    while (simulation.alpha() > simulation.alphaMin()) simulation.tick();
    callbacks.onSettle(snapshot());
  };

  if (!animate) {
    settleNow();
    return { cancel: () => undefined };
  }

  const step = () => {
    if (cancelled) return;
    for (let i = 0; i < TICKS_PER_FRAME; i += 1) simulation.tick();
    if (simulation.alpha() <= simulation.alphaMin()) {
      callbacks.onSettle(snapshot());
      return;
    }
    callbacks.onFrame(snapshot());
    timer = setTimeout(step, 16);
  };
  step();

  return {
    cancel: () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    },
  };
}
