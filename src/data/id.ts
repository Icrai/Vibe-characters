let counter = 0;

/**
 * Compact unique id: millisecond timestamp + monotonic counter + random tail.
 * Single-user, single-device app, so this is collision-safe without pulling
 * in a UUID dependency.
 */
export function newId(): string {
  counter = (counter + 1) % 1296; // 36^2
  const time = Date.now().toString(36);
  const count = counter.toString(36).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 10);
  return `${time}${count}${rand}`;
}
