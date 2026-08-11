export const MIN_SCALE = 0.25;
export const MAX_SCALE = 4;

export interface ViewTransform {
  scale: number;
  tx: number;
  ty: number;
}

/**
 * Transform that fits all nodes in the viewport with padding.
 * Screen = world * scale + translation.
 */
export function computeFitTransform(
  nodes: { x: number; y: number; radius: number }[],
  viewportWidth: number,
  viewportHeight: number,
  padding = 48,
): ViewTransform {
  if (nodes.length === 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return { scale: 1, tx: viewportWidth / 2, ty: viewportHeight / 2 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.radius);
    minY = Math.min(minY, n.y - n.radius);
    maxX = Math.max(maxX, n.x + n.radius);
    maxY = Math.max(maxY, n.y + n.radius);
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const scale = Math.min(
    MAX_SCALE,
    Math.max(
      MIN_SCALE,
      Math.min((viewportWidth - padding * 2) / width, (viewportHeight - padding * 2) / height),
    ),
  );
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  return {
    scale,
    tx: viewportWidth / 2 - centerX * scale,
    ty: viewportHeight / 2 - centerY * scale,
  };
}

export function clampScale(scale: number): number {
  'worklet';
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}
