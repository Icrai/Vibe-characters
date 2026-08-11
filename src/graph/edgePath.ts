import { Skia, type SkPath } from '@shopify/react-native-skia';

/** Perpendicular fan-out distance per curve index, world units. */
const CURVE_STEP = 22;
const ARROW_LENGTH = 9;
const ARROW_HALF_WIDTH = 4.5;

/**
 * Build the path for one edge: a straight line or (for parallel edges) a
 * quadratic curve, trimmed to node borders, plus an arrowhead when directed.
 * Worklet-safe: also used from Reanimated derived values while dragging.
 */
export function makeEdgePath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  fromRadius: number,
  toRadius: number,
  curve: number,
  directed: boolean,
): SkPath {
  'worklet';
  const path = Skia.Path.Make();
  const dx = toX - fromX;
  const dy = toY - fromY;
  const distance = Math.max(1e-3, Math.hypot(dx, dy));

  // Control point: midpoint pushed perpendicular for parallel-edge fan-out.
  const midX = (fromX + toX) / 2;
  const midY = (fromY + toY) / 2;
  const normX = -dy / distance;
  const normY = dx / distance;
  const offset = curve * CURVE_STEP;
  const controlX = midX + normX * offset;
  const controlY = midY + normY * offset;

  // Trim endpoints to the node borders along the local curve direction.
  const trim = (px: number, py: number, towardX: number, towardY: number, radius: number) => {
    const tdx = towardX - px;
    const tdy = towardY - py;
    const tLength = Math.max(1e-3, Math.hypot(tdx, tdy));
    return { x: px + (tdx / tLength) * radius, y: py + (tdy / tLength) * radius };
  };
  const start = trim(fromX, fromY, controlX, controlY, fromRadius);
  const end = trim(toX, toY, controlX, controlY, toRadius);

  path.moveTo(start.x, start.y);
  if (curve === 0) {
    path.lineTo(end.x, end.y);
  } else {
    path.quadTo(controlX, controlY, end.x, end.y);
  }

  if (directed) {
    // Arrow points along the curve's incoming direction at the target.
    const inX = end.x - controlX;
    const inY = end.y - controlY;
    const inLength = Math.max(1e-3, Math.hypot(inX, inY));
    const ux = inX / inLength;
    const uy = inY / inLength;
    const baseX = end.x - ux * ARROW_LENGTH;
    const baseY = end.y - uy * ARROW_LENGTH;
    path.moveTo(end.x, end.y);
    path.lineTo(baseX - uy * ARROW_HALF_WIDTH, baseY + ux * ARROW_HALF_WIDTH);
    path.lineTo(baseX + uy * ARROW_HALF_WIDTH, baseY - ux * ARROW_HALF_WIDTH);
    path.close();
  }

  return path;
}
