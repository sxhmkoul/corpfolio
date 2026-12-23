import { describe, expect, it, vi } from "vitest";
import { contrast } from "@/lib/card-look";
import { designSchema, FONT_PAIRING_KEYS, profileDataSchema, TEMPLATE_KEYS } from "@/lib/profile/schema";
import { PALETTES } from "@/lib/profile/looks";
import { FONT_PAIRINGS } from "@/components/site/font-pairings";
import { contrastIssues, fixColor, resolveTheme, THEMES } from "@/components/site/themes";

vi.mock("@/lib/fonts", () => {
  const font = (v: string) => ({ variable: v, className: v });
  return {
    inter: font("f-inter"),
    newsreader: font("f-minimal"),
    syne: font("f-studio"),
    plexCondensed: font("f-ledger"),
  };
});

const design = (input: object = {}) => designSchema.parse(input);
const v = (template: (typeof TEMPLATE_KEYS)[number], input: object = {}) =>
  resolveTheme(template, design(input)).vars as Record<string, string>;

describe("section backgrounds", () => {
  const looks: [string, Record<string, string>][] = [
    ...TEMPLATE_KEYS.map((t) => [t, v(t)] as [string, Record<string, string>]),
    ...Object.entries(PALETTES).map(([k, colors]) => [k, v("minimal", { colors })] as [string, Record<string, string>]),
  ];
  it.each(looks)("keeps every kind of text readable on every background in %s", (_, vars) => {
    for (const surface of ["tint", "invert", "accent", "image"]) {
      const on = (part: string) => vars[`--site-${surface}-${part}`]!;
      for (const part of ["ink", "muted", "link"])
        expect(contrast(on("bg"), on(part)), `${part} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(on("accent"), on("on-accent")), `button on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps white text readable over the brightest possible picture", () => {
    // The picture sits under black at 70% (section-frame.tsx), so a white one becomes #4d4d4d.
    const vars = v("minimal");
    for (const part of ["ink", "muted", "link"])
      expect(contrast("#4d4d4d", vars[`--site-image-${part}`]!)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("resolveTheme", () => {
  it.each(TEMPLATE_KEYS)("leaves %s exactly as it is with no overrides", (t) => {
    const out = v(t);
    expect(out).toMatchObject(THEMES[t].vars as Record<string, string>);
    expect(out).toMatchObject({ "--site-radius": "0", "--site-section-y": "4rem", "--site-heading-gap": "2.5rem" });
  });

  it("derives muted, surface and on-accent from a dark background and light text", () => {
    const out = v("minimal", { colors: { bg: "#0b1f3a", ink: "#f5f5f0", accent: "#f5f5f0" } });
    expect(out["--site-bg"]).toBe("#0b1f3a");
    expect(out["--site-ink"]).toBe("#f5f5f0");
    const muted = out["--site-muted"]!;
    expect(muted).not.toBe("#0b1f3a");
    expect(muted).not.toBe("#f5f5f0");
    expect(contrast(muted, "#0b1f3a")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(out["--site-on-accent"]!, out["--site-accent"]!)).toBeGreaterThanOrEqual(4.5);
  });

  it("rounds corners only when asked", () => {
    expect(v("ledger", { corners: "soft" })["--site-radius"]).not.toBe("0");
    expect(v("ledger", { corners: "square" })["--site-radius"]).toBe("0");
  });

  it("tightens spacing when compact", () => {
    const airy = parseFloat(v("studio", { density: "airy" })["--site-section-y"]!);
    const compact = parseFloat(v("studio", { density: "compact" })["--site-section-y"]!);
    expect(compact).toBeLessThan(airy);
  });

  it("sets the heading weight", () => {
    expect(v("minimal", { headingWeight: "heavy" })["--site-display-weight"]).toBe("800");
    expect(v("studio", { headingWeight: "regular" })["--site-display-weight"]).toBe("400");
  });

  it("keeps muted text readable after text is fixed", () => {
    const ink = fixColor("#ffffff", "#cccccc", 4.5);
    const out = v("ledger", { colors: { bg: "#ffffff", ink } });
    expect(contrast(out["--site-muted"]!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("uses a 3.2:1 accent for buttons but not for links", () => {
    const accent = "#8c8c8c"; // about 3.3:1 on white
    expect(contrast(accent, "#ffffff")).toBeGreaterThan(3);
    expect(contrast(accent, "#ffffff")).toBeLessThan(4.5);
    const out = v("ledger", { colors: { bg: "#ffffff", ink: "#111111", accent } });
    expect(out["--site-accent"]).toBe(accent);
    expect(out["--site-link"]).toBe("#111111");
  });
});

describe("contrastIssues", () => {
  it("names hard-to-read text and a faint accent", () => {
    const issues = contrastIssues({ bg: "#ffffff", ink: "#cccccc", accent: "#eeeeee" });
    expect(issues.map((i) => i.part)).toEqual(["ink", "accent"]);
    expect(issues[0]!.message).toBe("Text is hard to read on this background");
  });

  it("says nothing about a readable pair", () => {
    expect(contrastIssues({ bg: "#ffffff", ink: "#111111", accent: "#0d5c48" })).toEqual([]);
  });
});

describe("fixColor", () => {
  it("finds the nearest grey text that reads on white (AE2)", () => {
    const fixed = fixColor("#ffffff", "#cccccc", 4.5);
    expect(contrast(fixed, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(fixed.slice(i, i + 2), 16));
    expect(Math.max(r!, g!, b!) - Math.min(r!, g!, b!)).toBeLessThanOrEqual(2);
    // Nearest, not black.
    expect(contrast(fixed, "#ffffff")).toBeLessThan(5.5);
  });

  it("lightens text on a dark background", () => {
    const fixed = fixColor("#101010", "#333333", 4.5);
    expect(contrast(fixed, "#101010")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("designSchema", () => {
  it("refuses anything but #rrggbb colours", () => {
    expect(designSchema.safeParse({ colors: { bg: "red; background:url(x)" } }).success).toBe(false);
  });

  it("refuses an unknown font pairing", () => {
    expect(designSchema.safeParse({ font: "comic-sans" }).success).toBe(false);
  });

  it("gives a stored profile without a design the defaults", () => {
    expect(profileDataSchema.parse({}).design).toEqual({ colors: {}, corners: "square", density: "airy" });
  });
});

describe("font pairings", () => {
  it("points the display and body faces at the chosen pairing", () => {
    const out = v("ledger", { font: "fraunces" });
    expect(out["--site-display"]).toBe(`var(${FONT_PAIRINGS.fraunces.display})`);
    expect(out["--site-body"]).toBe(`var(${FONT_PAIRINGS.fraunces.body})`);
  });

  it.each(FONT_PAIRING_KEYS)("resolves %s", (key) => {
    const out = v("minimal", { font: key });
    expect(out["--site-display"]).toBe(`var(${FONT_PAIRINGS[key].display})`);
    expect(out["--site-body"]).toBe(`var(${FONT_PAIRINGS[key].body})`);
  });

  it("keeps the theme's own faces with no pairing chosen", () => {
    expect(v("studio")["--site-display"]).toBe("var(--font-studio)");
  });
});
