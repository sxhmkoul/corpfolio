import { IBM_Plex_Sans_Condensed, Newsreader, Syne } from "next/font/google";
import localFont from "next/font/local";

/**
 * App interface: Allo (allo-font on npm, SIL OFL 1.1), the variable font with
 * weight, optical size and roundness axes. Self-hosted through next/font so it
 * is preloaded and the Arial fallback is metric-matched (no layout shift).
 * Only the upright variable file: app chrome never sets italics.
 */
export const allo = localFont({
  src: "../../node_modules/allo-font/fonts/webfonts/AlloVariable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-app",
  display: "swap",
});

/** Template faces. Each template carries its own voice. */
export const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-minimal",
  style: ["normal", "italic"],
  display: "swap",
});
export const syne = Syne({ subsets: ["latin"], variable: "--font-studio", display: "swap" });
export const plexCondensed = IBM_Plex_Sans_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ledger",
  display: "swap",
});
