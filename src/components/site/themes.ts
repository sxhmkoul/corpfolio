import type { CSSProperties } from "react";
import { contrast, hexToOklab, mixOklab, oklabToHex } from "@/lib/card-look";
import { newsreader, plexCondensed, syne } from "@/lib/fonts";
import type { HeadingWeight, SiteDesign, TemplateKey } from "@/lib/profile/schema";
import { SECTION_STYLE, keysOf, type Surface } from "@/lib/profile/site-options";
import type { Tone } from "./artwork";
import { FONT_PAIRINGS } from "./font-pairings";

/**
 * A theme is a set of CSS variables on the site root: colours, faces and the hero's type. `--site-glyph` is the
 * width of an ordinary letter of the heading face at its heaviest, in em, measured in a browser (fit-name.tsx). Section
 * layouts read only these variables, so any layout works under any theme. The three themes keep the
 * colours and faces of the original Minimal, Studio and Ledger designs. Names and blurbs are TEMPLATE_INFO.
 */
export type Theme = {
  fonts: string;
  vars: CSSProperties;
};

/** What an accent background uses in each starter theme, whose own accent is its text colour. */
const THEME_BAND: Record<TemplateKey, string> = { minimal: "#0d5c48", studio: "#e9b44c", ledger: "#1f4e79" };

const vars = (v: Record<`--site-${string}`, string>) => v as CSSProperties;

export const THEMES: Record<TemplateKey, Theme> = {
  minimal: {
    fonts: newsreader.variable,
    vars: vars({
      "--site-bg": "#f7f8f6",
      "--site-ink": "#1c2229",
      "--site-muted": "#555f69",
      "--site-rule": "#d9ddd8",
      "--site-surface": "#eceee9",
      "--site-accent": "#1c2229",
      "--site-on-accent": "#f7f8f6",
      "--site-link": "#0d5c48",
      "--site-display": "var(--font-minimal)",
      "--site-body": "var(--font-minimal)",
      "--site-glyph": "0.65",
      "--site-display-weight": "500",
      "--site-display-tracking": "-0.01em",
      "--site-hero-size": "clamp(2.6rem, 6vw, 4.25rem)",
      "--site-hero-leading": "1.05",
      "--site-max": "60rem",
      "--site-body-size": "1.125rem",
    }),
  },
  studio: {
    fonts: syne.variable,
    vars: vars({
      "--site-bg": "#0f3d33",
      "--site-ink": "#eaf0ec",
      "--site-muted": "#a9c2b8",
      "--site-rule": "#2e5c50",
      "--site-surface": "#164a3e",
      "--site-accent": "#eaf0ec",
      "--site-on-accent": "#0f3d33",
      "--site-link": "#eaf0ec",
      "--site-display": "var(--font-studio)",
      "--site-body": "var(--font-studio)",
      "--site-glyph": "1.12",
      "--site-display-weight": "800",
      "--site-display-tracking": "-0.035em",
      "--site-hero-size": "clamp(3rem, 10vw, 7.5rem)",
      "--site-hero-leading": "0.92",
      "--site-max": "76rem",
      "--site-body-size": "1.0625rem",
    }),
  },
  ledger: {
    fonts: plexCondensed.variable,
    vars: vars({
      "--site-bg": "#ffffff",
      "--site-ink": "#16202c",
      "--site-muted": "#4f5a66",
      "--site-rule": "#e3e7eb",
      "--site-surface": "#f3f5f7",
      "--site-accent": "#16202c",
      "--site-on-accent": "#ffffff",
      "--site-link": "#16202c",
      "--site-display": "var(--font-ledger)",
      "--site-body": "var(--font-ledger)",
      "--site-glyph": "0.55",
      "--site-display-weight": "600",
      "--site-display-tracking": "-0.01em",
      "--site-hero-size": "clamp(2.25rem, 4.5vw, 3.25rem)",
      "--site-hero-leading": "1.05",
      "--site-max": "72rem",
      "--site-body-size": "1.0625rem",
    }),
  },
};

/** Text needs 4.5:1 against the background; an accent used for buttons and rules needs 3:1. */
const TEXT_CONTRAST = 4.5;
const ACCENT_CONTRAST = 3;

const HEADING_WEIGHT_VALUES: Record<HeadingWeight, string> = { regular: "400", bold: "700", heavy: "800" };

/** Corner and spacing variables. Square and airy are the starter themes' own look. */
const SHAPE = {
  corners: { square: { "--site-radius": "0" }, soft: { "--site-radius": "0.5rem" } },
  density: {
    airy: { "--site-section-y": "4rem", "--site-heading-gap": "2.5rem" },
    compact: { "--site-section-y": "2.5rem", "--site-heading-gap": "1.5rem" },
  },
} as const;

/** `color` with its OKLab lightness moved the least distance that reaches `target` contrast against `bg`. Hue is kept. */
export function fixColor(bg: string, color: string, target: number): string {
  if (contrast(bg, color) >= target) return color;
  const [L, A, B] = hexToOklab(color);
  for (let step = 0.005; step <= 1; step += 0.005) {
    for (const next of [L - step, L + step]) {
      if (next < 0 || next > 1) continue;
      const hex = oklabToHex([next, A, B]);
      if (contrast(bg, hex) >= target) return hex;
    }
  }
  return contrast(bg, "#000000") >= contrast(bg, "#ffffff") ? "#000000" : "#ffffff";
}

export type ContrastIssue = { part: "ink" | "accent"; message: string; ratio: number };

/** The hard-to-read pairs in a set of site colours, in the order the editor shows them. Never blocks a save. */
export function contrastIssues(c: { bg: string; ink: string; accent: string }): ContrastIssue[] {
  const issues: ContrastIssue[] = [];
  const ink = contrast(c.bg, c.ink);
  if (ink < TEXT_CONTRAST) issues.push({ part: "ink", message: "Text is hard to read on this background", ratio: ink });
  const accent = contrast(c.bg, c.accent);
  if (accent < ACCENT_CONTRAST)
    issues.push({ part: "accent", message: "The accent is hard to see on this background", ratio: accent });
  return issues;
}

/** Muted text: a mix of text into background, pulled back toward the text colour until it still reads at 4.5:1. */
function mutedFor(bg: string, ink: string) {
  for (let p = 0.7; p <= 1; p += 0.02) {
    const m = mixOklab(ink, p, bg);
    if (contrast(m, bg) >= TEXT_CONTRAST) return m;
  }
  return ink;
}

function onAccentFor(accent: string, bg: string, ink: string) {
  const pick = [bg, ink].find((c) => contrast(c, accent) >= TEXT_CONTRAST);
  if (pick) return pick;
  return contrast(accent, "#0a0a0a") >= contrast(accent, "#ffffff") ? "#0a0a0a" : "#ffffff";
}

/** The colours a section's background changes, as the names after `--site-`. */
const PALETTE_PARTS = ["bg", "ink", "muted", "rule", "surface", "accent", "on-accent", "link"] as const;
type Palette = Record<(typeof PALETTE_PARTS)[number], string>;

/** A readable set of colours for text on `bg`: muted text, lines, buttons and links all follow from it. */
function paletteOn(bg: string, ink: string, accent: string): Palette {
  const button = contrast(bg, accent) >= ACCENT_CONTRAST ? accent : ink;
  return {
    bg,
    ink,
    muted: mutedFor(bg, ink),
    rule: mixOklab(ink, 0.2, bg),
    surface: mixOklab(ink, 0.07, bg),
    accent: button,
    "on-accent": onAccentFor(button, bg, ink),
    link: contrast(button, bg) >= TEXT_CONTRAST ? button : ink,
  };
}

/** White on a picture darkened enough that even a white one leaves the text readable. */
const ON_IMAGE: Palette = {
  bg: "#111111",
  ink: "#ffffff",
  muted: "#e2e2e2",
  rule: "#8a8a8a",
  surface: "#2a2a2a",
  accent: "#ffffff",
  "on-accent": "#111111",
  link: "#ffffff",
};

/**
 * Every section background's colours as wrapper variables, such as `--site-invert-ink`. A section with that
 * background points its own `--site-ink` at it (site.css), so layouts keep reading the same few variables,
 * and the editor's preview recolours every section by setting variables on the wrapper alone.
 */
function surfaceVars(v: Record<string, string>, band: string): Record<string, string> {
  const [bg, ink, accent] = [v["--site-bg"]!, v["--site-ink"]!, v["--site-accent"]!];
  const tint = mixOklab(ink, 0.08, bg);
  const palettes: Record<Exclude<Surface, "plain">, Palette> = {
    tint: paletteOn(tint, ink, accent),
    invert: paletteOn(ink, bg, accent),
    accent: paletteOn(band, onAccentFor(band, bg, ink), onAccentFor(band, bg, ink)),
    image: ON_IMAGE,
    // The page's own colours, with a sculpture standing on them.
    art: Object.fromEntries(PALETTE_PARTS.map((part) => [part, v[`--site-${part}`]!])) as Palette,
  };
  return Object.fromEntries(
    Object.entries(palettes).flatMap(([surface, p]) =>
      PALETTE_PARTS.map((part) => [`--site-${surface}-${part}`, p[part]]),
    ),
  );
}

const varOn = (surface: string | undefined, part: (typeof PALETTE_PARTS)[number]) =>
  !surface || surface === "plain" ? `--site-${part}` : `--site-${surface}-${part}`;

/** The variable holding muted text for a background, for the card's caption, which can't read site variables. */
export const mutedVar = (surface: string | undefined) => varOn(surface, "muted");

/** Light text means a dark background, where a sculpture is lit out of the dark; dark text means a pale one. */
export function toneOn(vars: Record<string, string>, surface: string | undefined): Tone {
  const lightness = (part: "bg" | "ink") => hexToOklab(vars[varOn(surface, part)]!)[0];
  return lightness("ink") > lightness("bg") ? "dark" : "pale";
}

export const tonesOf = (vars: Record<string, string>) =>
  Object.fromEntries(keysOf(SECTION_STYLE.surface.options).map((s) => [s, toneOn(vars, s)])) as Record<Surface, Tone>;

/**
 * A starter theme with the owner's changes applied: the full set of site variables plus the font class.
 * The editor's swatches, its live preview and the site itself all call this, so they cannot disagree.
 */
export function resolveTheme(template: TemplateKey, design: SiteDesign): Theme {
  const base = THEMES[template] ?? THEMES.minimal;
  const theme = base.vars as Record<string, string>;
  const out: Record<string, string> = {
    ...theme,
    ...SHAPE.corners[design.corners],
    ...SHAPE.density[design.density],
  };
  if (design.headingWeight) out["--site-display-weight"] = HEADING_WEIGHT_VALUES[design.headingWeight];
  const pairing = design.font && FONT_PAIRINGS[design.font];
  if (pairing) {
    out["--site-display"] = `var(${pairing.display})`;
    out["--site-body"] = `var(${pairing.body})`;
    out["--site-glyph"] = String(pairing.glyph);
  }

  const { bg: bgSet, ink: inkSet, accent: accentSet } = design.colors;
  if (bgSet || inkSet || accentSet) {
    const bg = bgSet ?? theme["--site-bg"]!;
    const ink = inkSet ?? theme["--site-ink"]!;
    // Every starter theme uses its text colour as the accent; keep that pairing when only text changes.
    const accent = accentSet ?? (theme["--site-accent"] === theme["--site-ink"] ? ink : theme["--site-accent"]!);
    Object.assign(out, {
      "--site-accent": accent,
      "--site-on-accent": onAccentFor(accent, bg, ink),
      "--site-link": contrast(accent, bg) >= TEXT_CONTRAST ? accent : ink,
    });
    if (bgSet || inkSet)
      Object.assign(out, {
        "--site-bg": bg,
        "--site-ink": ink,
        "--site-muted": mutedFor(bg, ink),
        "--site-rule": mixOklab(ink, 0.16, bg),
        "--site-surface": mixOklab(ink, 0.06, bg),
      });
  }
  const band = accentSet ?? THEME_BAND[template] ?? THEME_BAND.minimal;
  return { fonts: base.fonts, vars: { ...out, ...surfaceVars(out, band) } as CSSProperties };
}
