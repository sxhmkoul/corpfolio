import type { FontPairingKey } from "@/lib/profile/schema";

/**
 * The curated font pairings, by key: a name for the picker and the CSS variables their faces set.
 * `glyph` is the heading face's letter width, as `--site-glyph` (themes.ts).
 * This module loads no fonts, so code that only resolves theme variables pulls in no faces;
 * the faces themselves are declared in ./site-fonts.
 */
export const FONT_PAIRINGS: Record<FontPairingKey, { name: string; display: string; body: string; glyph: number }> = {
  "newsreader-inter": { name: "Newsreader and Inter", display: "--font-minimal", body: "--font-sans", glyph: 0.65 },
  fraunces: { name: "Fraunces and Manrope", display: "--font-pair-fraunces", body: "--font-pair-manrope", glyph: 0.68 },
  "space-grotesk": { name: "Space Grotesk", display: "--font-pair-space", body: "--font-pair-space", glyph: 0.63 },
  "barlow-condensed": {
    name: "Barlow Condensed and Barlow",
    display: "--font-pair-barlow-condensed",
    body: "--font-pair-barlow",
    glyph: 0.46,
  },
  "plex-mono": {
    name: "IBM Plex Mono and Plex Sans",
    display: "--font-pair-plex-mono",
    body: "--font-pair-plex-sans",
    glyph: 0.78,
  },
  archivo: { name: "Archivo", display: "--font-pair-archivo", body: "--font-pair-archivo", glyph: 0.66 },
};
