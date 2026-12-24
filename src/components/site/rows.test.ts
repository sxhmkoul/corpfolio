import { describe, expect, it } from "vitest";
import { evenColumns, fillRows } from "./rows";

/** Pictures per row, read back from the gaps each one reports. */
function perRow(shapes: number[], target: number) {
  const places = fillRows(shapes, target);
  const rows: number[] = [];
  for (let i = 0; i < places.length; i += places[i]!.gaps + 1) rows.push(places[i]!.gaps + 1);
  return rows;
}

describe("fillRows", () => {
  it("fills every row exactly", () => {
    const places = fillRows([1.5, 1.5, 0.7, 1.8, 1, 1.5, 1.3], 3.4);
    for (let i = 0; i < places.length; i += places[i]!.gaps + 1) {
      const row = places.slice(i, i + places[i]!.gaps + 1);
      expect(row.reduce((n, p) => n + p.share, 0)).toBeCloseTo(1);
    }
  });

  it.each([2, 3, 4, 5, 6, 7, 8, 9, 10])("never leaves the last of %i pictures alone on a wide screen", (n) => {
    expect(perRow(Array(n).fill(1.5), 3.4).at(-1)).toBeGreaterThan(1);
  });

  it("does not blow a single upright picture up to the full width", () => {
    expect(fillRows([0.7], 3.4)[0]!.share).toBeLessThan(0.5);
  });
});

describe("evenColumns", () => {
  it("avoids three columns when one tile would be left over", () => {
    expect([2, 3, 4, 5, 6, 7].map(evenColumns)).toEqual([2, 3, 2, 3, 3, 2]);
  });
});
