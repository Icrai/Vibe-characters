import { Gesture } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { clampScale } from '@/graph/fit';

export interface HitNode {
  id: string;
  x: number;
  y: number;
  radius: number;
}

interface GestureCallbacks {
  onTapNode: (nodeId: string | null) => void;
  onLongPressNode: (nodeId: string) => void;
  onDoubleTap: () => void;
  onNodeDragStart: (nodeId: string) => void;
  onNodeDragEnd: (nodeId: string, x: number, y: number) => void;
}

/**
 * Composes pan/pinch/tap/double-tap/long-press for the graph. Viewport pan,
 * pinch zoom, and node dragging run entirely on the UI thread; only discrete
 * events (tap, long-press, drag start/end) cross to JS.
 */
export function useGraphGestures(
  scale: SharedValue<number>,
  tx: SharedValue<number>,
  ty: SharedValue<number>,
  nodesShared: SharedValue<HitNode[]>,
  dragNodeId: SharedValue<string | null>,
  dragX: SharedValue<number>,
  dragY: SharedValue<number>,
  callbacks: GestureCallbacks,
) {
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchStartScale = useSharedValue(1);
  const pinchStartTx = useSharedValue(0);
  const pinchStartTy = useSharedValue(0);

  const hitTest = (screenX: number, screenY: number): HitNode | null => {
    'worklet';
    const worldX = (screenX - tx.value) / scale.value;
    const worldY = (screenY - ty.value) / scale.value;
    const nodes = nodesShared.value;
    // Iterate backwards so nodes drawn last (on top) win.
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const node = nodes[i];
      if (!node) continue;
      const dx = worldX - node.x;
      const dy = worldY - node.y;
      if (dx * dx + dy * dy <= (node.radius + 8) * (node.radius + 8)) return node;
    }
    return null;
  };

  const pan = Gesture.Pan()
    .maxPointers(1)
    .onStart((e) => {
      const hit = hitTest(e.x, e.y);
      if (hit) {
        dragNodeId.value = hit.id;
        dragX.value = hit.x;
        dragY.value = hit.y;
        runOnJS(callbacks.onNodeDragStart)(hit.id);
      } else {
        dragNodeId.value = null;
        panStartX.value = tx.value;
        panStartY.value = ty.value;
      }
    })
    .onUpdate((e) => {
      if (dragNodeId.value !== null) {
        dragX.value = (e.x - tx.value) / scale.value;
        dragY.value = (e.y - ty.value) / scale.value;
      } else {
        tx.value = panStartX.value + e.translationX;
        ty.value = panStartY.value + e.translationY;
      }
    })
    .onEnd(() => {
      const id = dragNodeId.value;
      if (id !== null) {
        dragNodeId.value = null;
        runOnJS(callbacks.onNodeDragEnd)(id, dragX.value, dragY.value);
      }
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      pinchStartScale.value = scale.value;
      pinchStartTx.value = tx.value;
      pinchStartTy.value = ty.value;
    })
    .onUpdate((e) => {
      const next = clampScale(pinchStartScale.value * e.scale);
      const ratio = next / pinchStartScale.value;
      // Keep the pinch focal point fixed on screen.
      tx.value = e.focalX - (e.focalX - pinchStartTx.value) * ratio;
      ty.value = e.focalY - (e.focalY - pinchStartTy.value) * ratio;
      scale.value = next;
    });

  const tap = Gesture.Tap().onEnd((e) => {
    const hit = hitTest(e.x, e.y);
    runOnJS(callbacks.onTapNode)(hit ? hit.id : null);
  });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      runOnJS(callbacks.onDoubleTap)();
    });

  const longPress = Gesture.LongPress()
    .minDuration(350)
    .onStart((e) => {
      const hit = hitTest(e.x, e.y);
      if (hit) runOnJS(callbacks.onLongPressNode)(hit.id);
    });

  const taps = Gesture.Exclusive(doubleTap, longPress, tap);
  return Gesture.Simultaneous(pan, pinch, taps);
}
