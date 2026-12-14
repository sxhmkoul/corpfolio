import { describe, expect, it } from "vitest";
import { cardLook, contrast } from "./card-look";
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
