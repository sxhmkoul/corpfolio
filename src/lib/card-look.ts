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

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToOklab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255)) as [
    number,
    number,
    number,
  ];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabToHex([L, A, B]: [number, number, number]): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${rgb
    .map((c) =>
      Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * CSS `color-mix(in oklab, a p, b)` worked out to a #rrggbb colour. The link-preview renderer can't
 * evaluate color-mix(), so the card's colours are computed here, the same way, for both the page and the image.
 */
export function mixOklab(a: string, p: number, b: string): string {
  const x = hexToOklab(a);
  const y = hexToOklab(b);
  return oklabToHex([0, 1, 2].map((i) => x[i]! * p + y[i]! * (1 - p)) as [number, number, number]);
}

/**
 * The colours a card style resolves to, all as #rrggbb. Ink is whichever of black or white reads better on the stock,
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
    muted: mixOklab(ink, 0.66, bg),
    edge: dark ? "transparent" : mixOklab(ink, 0.14, bg),
    back,
    backMuted: mixOklab(PAPER, 0.7, back),
    qrTile: luminance(bg) < 0.6,
  };
}
