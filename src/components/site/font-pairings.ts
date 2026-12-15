import type { FontPairingKey } from "@/lib/profile/schema";

/**
 * The curated font pairings, by key: a name for the picker and the CSS variables their faces set.
 * This module loads no fonts, so code that only resolves theme variables pulls in no faces;
 * the faces themselves are declared in ./site-fonts.
 */
export const FONT_PAIRINGS: Record<FontPairingKey, { name: string; display: string; body: string }> = {
  "newsreader-inter": { name: "Newsreader and Inter", display: "--font-minimal", body: "--font-sans" },
  fraunces: { name: "Fraunces and Manrope", display: "--font-pair-fraunces", body: "--font-pair-manrope" },
  "space-grotesk": { name: "Space Grotesk", display: "--font-pair-space", body: "--font-pair-space" },
  "barlow-condensed": {
    name: "Barlow Condensed and Barlow",
    display: "--font-pair-barlow-condensed",
    body: "--font-pair-barlow",
  },
  "plex-mono": { name: "IBM Plex Mono and Plex Sans", display: "--font-pair-plex-mono", body: "--font-pair-plex-sans" },
  archivo: { name: "Archivo", display: "--font-pair-archivo", body: "--font-pair-archivo" },
};
