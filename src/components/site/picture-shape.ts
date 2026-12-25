/** A picture's width over its height, kept within what a layout can hold; `fallback` when the size isn't known. */
export function shapeOf({ width, height }: { width: number; height: number }, fallback = 4 / 3): number {
  if (!width || !height) return fallback;
  return Math.min(3, Math.max(0.5, width / height));
}
