import { describe, expect, it } from "vitest";
import { cardLook, contrast, mixOklab } from "./card-look";
import { cardStyleSchema } from "./profile/schema";

const look = (input: object) => cardLook(cardStyleSchema.parse(input));

describe("cardLook", () => {
  it("prints black on white stock with a black back", () => {
    const l = look({});
    expect(l).toMatchObject({ bg: "#ffffff", ink: "#0a0a0a", dark: false, back: "#111111", qrTile: false });
  });

  it("prints white on dark stock, keeps the stock on the back and tiles the QR", () => {
    const l = look({ stock: "navy" });
    expect(l).toMatchObject({ ink: "#ffffff", dark: true, back: "#14243f", qrTile: true });
  });

  it.each(["#ffeb3b", "#ff5722", "#00bcd4", "#7b1fa2", "#888888", "#000000", "#ffffff"])(
    "keeps a custom %s stock readable (at least 4.5:1)",
    (custom) => {
      const l = look({ stock: "custom", custom });
      expect(contrast(l.bg, l.ink)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("refuses anything but a #rrggbb colour", () => {
    expect(cardStyleSchema.safeParse({ stock: "custom", custom: "red; background:url(x)" }).success).toBe(false);
  });
});

/** color-mix(in oklab, A p%, B) as Chrome draws it, read back from a canvas pixel. */
const CHROME: [string, number, string, string][] = [
  ["#0a0a0a", 66, "#ffffff", "#515151"],
  ["#0a0a0a", 14, "#ffffff", "#d7d7d7"],
  ["#0a0a0a", 66, "#e7e5e4", "#4b4a4a"],
  ["#0a0a0a", 14, "#e7e5e4", "#c3c2c1"],
  ["#ffffff", 66, "#e7e5e4", "#f7f6f6"],
  ["#ffffff", 14, "#e7e5e4", "#eae9e8"],
  ["#ffffff", 70, "#e7e5e4", "#f8f7f7"],
  ["#0a0a0a", 66, "#111111", "#0c0c0c"],
  ["#0a0a0a", 14, "#111111", "#101010"],
  ["#ffffff", 66, "#111111", "#a5a5a5"],
  ["#ffffff", 14, "#111111", "#2c2c2c"],
  ["#ffffff", 70, "#111111", "#afafaf"],
  ["#0a0a0a", 66, "#14243f", "#0e131b"],
  ["#0a0a0a", 14, "#14243f", "#132037"],
  ["#ffffff", 66, "#14243f", "#a7aeba"],
  ["#ffffff", 14, "#14243f", "#303f58"],
  ["#ffffff", 70, "#14243f", "#b1b7c2"],
  ["#0a0a0a", 66, "#16382c", "#0f1915"],
  ["#0a0a0a", 14, "#16382c", "#153127"],
  ["#ffffff", 66, "#16382c", "#aab6b1"],
  ["#ffffff", 14, "#16382c", "#345145"],
  ["#ffffff", 70, "#16382c", "#b4bfba"],
  ["#0a0a0a", 66, "#4b1621", "#1f0f12"],
  ["#0a0a0a", 14, "#4b1621", "#41151e"],
  ["#ffffff", 66, "#4b1621", "#c1aaac"],
  ["#ffffff", 14, "#4b1621", "#64343b"],
  ["#ffffff", 70, "#4b1621", "#c8b4b6"],
  ["#0a0a0a", 66, "#1f3a5f", "#121a25"],
  ["#0a0a0a", 14, "#1f3a5f", "#1c3352"],
  ["#ffffff", 66, "#1f3a5f", "#adb8c7"],
  ["#ffffff", 14, "#1f3a5f", "#3b5374"],
  ["#ffffff", 70, "#1f3a5f", "#b6c0cd"],
  ["#0a0a0a", 66, "#c9b8e8", "#423e4b"],
  ["#0a0a0a", 14, "#c9b8e8", "#aa9cc4"],
  ["#ffffff", 66, "#c9b8e8", "#ece7f8"],
  ["#ffffff", 14, "#c9b8e8", "#d0c2eb"],
  ["#ffffff", 70, "#c9b8e8", "#eeeaf9"],
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

describe("mixOklab", () => {
  it.each(CHROME)("mixes %s at %i% into %s like the browser (%s)", (a, p, b, expected) => {
    const got = rgb(mixOklab(a, p / 100, b));
    rgb(expected).forEach((v, i) => expect(Math.abs(got[i]! - v)).toBeLessThanOrEqual(1));
  });

  it("gives every card colour as #rrggbb, which the preview renderer can draw", () => {
    for (const stock of ["white", "stone", "black", "navy", "forest", "oxblood", "custom"]) {
      const l = look({ stock, custom: "#c9b8e8" });
      for (const v of [l.bg, l.ink, l.muted, l.back, l.backMuted]) expect(v).toMatch(/^#[0-9a-f]{6}$/);
      expect(l.edge === "transparent" || /^#[0-9a-f]{6}$/.test(l.edge)).toBe(true);
    }
  });
});
