/** Where a picture sits in a filled row: its share of the row's width, and how many gaps the row has. */
export type RowPlace = { share: number; gaps: number };

/**
 * Splits pictures into rows that each fill the full width, keeping their order. `target` is the widths of a
 * good row added together, for a height of 1. The split whose rows come closest to it wins, so the last row is
 * never one stray picture unless there is only one, or it is wide enough to be a row by itself.
 */
export function fillRows(shapes: number[], target: number): RowPlace[] {
  const n = shapes.length;
  const cost = [0, ...Array<number>(n).fill(Infinity)];
  const from = Array<number>(n + 1).fill(0);
  for (let end = 1; end <= n; end++) {
    let sum = 0;
    for (let start = end - 1; start >= 0; start--) {
      sum += shapes[start]!;
      const c = cost[start]! + (sum - target) ** 2;
      if (c < cost[end]!) {
        cost[end] = c;
        from[end] = start;
      }
    }
  }
  const out: RowPlace[] = Array(n);
  for (let end = n; end > 0; end = from[end]!) {
    const row = shapes.slice(from[end], end);
    // A lone upright picture is not blown up to the full width.
    const sum = Math.max(
      target * 0.55,
      row.reduce((a, b) => a + b, 0),
    );
    row.forEach((shape, i) => (out[from[end]! + i] = { share: shape / sum, gaps: row.length - 1 }));
  }
  return out;
}

/** Columns for a set of tiles so the last row is full, or two short rather than one stray tile. */
export const evenColumns = (n: number): 2 | 3 => (n % 3 === 0 || (n % 3 === 2 && n > 2) ? 3 : 2);
