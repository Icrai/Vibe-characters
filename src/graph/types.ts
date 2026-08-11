export interface GraphNode {
  id: string;
  name: string;
  color: string;
  /** Radius in world units, scaled by degree. */
  radius: number;
  x: number;
  y: number;
  pinned: boolean;
  /** True when x/y came from a persisted layout rather than a fresh guess. */
  placed: boolean;
}

export interface GraphEdge {
  id: string;
  fromId: string;
  toId: string;
  typeId: string;
  color: string;
  /** Stroke width in world units (from strength 1–5). */
  width: number;
  directed: boolean;
  /**
   * Curvature offset index for parallel edges between the same pair:
   * 0 for a lone edge, symmetric offsets (-1, 1, -2, …) otherwise.
   */
  curve: number;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Signature of the node/edge sets; layout re-warms when it changes. */
  signature: string;
}
