import { Canvas, Circle, Group, Path, Text as SkiaText, matchFont } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Platform, StyleSheet } from 'react-native';
import {
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { makeEdgePath } from '@/graph/edgePath';
import type { Graph, GraphNode } from '@/graph/types';
import { colors } from '@/theme/tokens';

const LABEL_ZOOM_THRESHOLD = 0.55;
const DIM_OPACITY = 0.15;

const labelFont = matchFont({
  fontFamily: Platform.select({ ios: 'Helvetica', default: 'sans-serif' }),
  fontSize: 11,
});

interface GraphCanvasProps {
  graph: Graph;
  scale: SharedValue<number>;
  tx: SharedValue<number>;
  ty: SharedValue<number>;
  /** Node ids to render at full opacity in ego view; null → everything full. */
  egoIds: ReadonlySet<string> | null;
  /** While a node is dragged its live position comes from shared values. */
  draggedNodeId: string | null;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
}

/** Pure Skia renderer. Pan/zoom is a UI-thread transform; the tree only
 * re-renders when graph data, filters, ego state, or drag target change. */
export function GraphCanvas({ graph, scale, tx, ty, egoIds, draggedNodeId, dragX, dragY }: GraphCanvasProps) {
  const transform = useDerivedValue(() => [
    { translateX: tx.value },
    { translateY: ty.value },
    { scale: scale.value },
  ]);
  const labelOpacity = useDerivedValue(() =>
    scale.value >= LABEL_ZOOM_THRESHOLD ? 1 : 0,
  );

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes],
  );

  const staticEdges = useMemo(
    () =>
      graph.edges.filter(
        (e) => e.fromId !== draggedNodeId && e.toId !== draggedNodeId,
      ),
    [graph.edges, draggedNodeId],
  );
  const dynamicEdges = useMemo(
    () =>
      draggedNodeId
        ? graph.edges.filter((e) => e.fromId === draggedNodeId || e.toId === draggedNodeId)
        : [],
    [graph.edges, draggedNodeId],
  );

  const inEgo = (id: string) => egoIds === null || egoIds.has(id);
  const edgeInEgo = (fromId: string, toId: string) => inEgo(fromId) && inEgo(toId);

  return (
    <Canvas style={styles.canvas}>
      <Group transform={transform}>
        {staticEdges.map((edge) => {
          const from = nodeById.get(edge.fromId);
          const to = nodeById.get(edge.toId);
          if (!from || !to) return null;
          return (
            <Path
              key={edge.id}
              path={makeEdgePath(from.x, from.y, to.x, to.y, from.radius, to.radius, edge.curve, edge.directed)}
              color={edge.color}
              style="stroke"
              strokeWidth={edge.width}
              opacity={edgeInEgo(edge.fromId, edge.toId) ? 0.85 : DIM_OPACITY}
            />
          );
        })}
        {dynamicEdges.map((edge) => (
          <DynamicEdge
            key={edge.id}
            edge={edge}
            nodeById={nodeById}
            draggedNodeId={draggedNodeId ?? ''}
            dragX={dragX}
            dragY={dragY}
            dimmed={!edgeInEgo(edge.fromId, edge.toId)}
          />
        ))}
        {graph.nodes.map((node) =>
          node.id === draggedNodeId ? (
            <Group key={node.id}>
              <Circle cx={dragX} cy={dragY} r={node.radius} color={node.color} />
              <Circle cx={dragX} cy={dragY} r={node.radius} color={colors.text} style="stroke" strokeWidth={2} />
            </Group>
          ) : (
            <Group key={node.id} opacity={inEgo(node.id) ? 1 : DIM_OPACITY}>
              <Circle cx={node.x} cy={node.y} r={node.radius} color={node.color} />
              {node.pinned ? (
                <Circle
                  cx={node.x}
                  cy={node.y}
                  r={node.radius + 3}
                  color={colors.textFaint}
                  style="stroke"
                  strokeWidth={1.5}
                />
              ) : null}
            </Group>
          ),
        )}
        <Group opacity={labelOpacity}>
          {graph.nodes.map((node) =>
            node.id === draggedNodeId ? null : (
              <NodeLabel key={node.id} node={node} dimmed={!inEgo(node.id)} />
            ),
          )}
        </Group>
      </Group>
    </Canvas>
  );
}

function NodeLabel({ node, dimmed }: { node: GraphNode; dimmed: boolean }) {
  const width = labelFont.measureText(node.name).width;
  return (
    <SkiaText
      x={node.x - width / 2}
      y={node.y + node.radius + 14}
      text={node.name}
      font={labelFont}
      color={colors.textMuted}
      opacity={dimmed ? DIM_OPACITY : 1}
    />
  );
}

function DynamicEdge({
  edge,
  nodeById,
  draggedNodeId,
  dragX,
  dragY,
  dimmed,
}: {
  edge: Graph['edges'][number];
  nodeById: Map<string, GraphNode>;
  draggedNodeId: string;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
  dimmed: boolean;
}) {
  const from = nodeById.get(edge.fromId);
  const to = nodeById.get(edge.toId);
  const fromDragged = edge.fromId === draggedNodeId;
  // Snapshot static endpoint values for the worklet.
  const staticX = fromDragged ? (to?.x ?? 0) : (from?.x ?? 0);
  const staticY = fromDragged ? (to?.y ?? 0) : (from?.y ?? 0);
  const staticRadius = fromDragged ? (to?.radius ?? 0) : (from?.radius ?? 0);
  const draggedRadius = fromDragged ? (from?.radius ?? 0) : (to?.radius ?? 0);
  const { curve, directed } = edge;

  const path = useDerivedValue(() => {
    const fx = fromDragged ? dragX.value : staticX;
    const fy = fromDragged ? dragY.value : staticY;
    const txv = fromDragged ? staticX : dragX.value;
    const tyv = fromDragged ? staticY : dragY.value;
    const fr = fromDragged ? draggedRadius : staticRadius;
    const tr = fromDragged ? staticRadius : draggedRadius;
    return makeEdgePath(fx, fy, txv, tyv, fr, tr, curve, directed);
  });

  if (!from || !to) return null;
  return (
    <Path
      path={path}
      color={edge.color}
      style="stroke"
      strokeWidth={edge.width}
      opacity={dimmed ? DIM_OPACITY : 0.85}
    />
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1, backgroundColor: colors.background },
});
