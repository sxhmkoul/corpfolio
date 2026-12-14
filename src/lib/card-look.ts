import { CARD_STOCKS, type CardStyle } from "@/lib/profile/schema";

const INK = "#0a0a0a";
const PAPER = "#ffffff";
const BACK = "#111111";

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The colours a card style resolves to. Ink is whichever of black or white reads better on the stock,
 * so a custom colour can never produce an unreadable card. The QR sits on a white tile whenever the stock
 * is not near-white, because scanners need dark modules on a light ground.
 */
export function cardLook(style: CardStyle) {
  const bg = style.stock === "custom" ? style.custom.toLowerCase() : CARD_STOCKS[style.stock].color;
  const ink = contrast(bg, INK) >= contrast(bg, PAPER) ? INK : PAPER;
  const dark = ink === PAPER;
  const back = dark ? bg : BACK;
  return {
    bg,
    ink,
    dark,
    muted: `color-mix(in oklab, ${ink} 66%, ${bg})`,
    edge: dark ? "transparent" : `color-mix(in oklab, ${ink} 14%, ${bg})`,
    back,
    backMuted: `color-mix(in oklab, ${PAPER} 70%, ${back})`,
    qrTile: luminance(bg) < 0.6,
  };
}
