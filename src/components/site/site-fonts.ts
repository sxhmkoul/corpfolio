import {
  Archivo,
  Barlow,
  Barlow_Condensed,
  Fraunces,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Manrope,
  Space_Grotesk,
} from "next/font/google";
import { inter, newsreader, plexCondensed, syne } from "@/lib/fonts";

/**
 * Every face a site can use: the starter themes' own and the curated pairings'. Imported only by site
 * pages, the preview and the theme editor. None are preloaded: the browser downloads a face only when
 * the page actually uses it, so a site pays for its own pairing and nothing else.
 */
// next/font needs every option written out as a literal in each call.
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-pair-fraunces" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-pair-manrope" });
const space = Space_Grotesk({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-pair-space" });
const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-pair-barlow-condensed",
});
const barlow = Barlow({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-pair-barlow",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500", "600", "700"],
  variable: "--font-pair-plex-mono",
});
const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-pair-plex-sans",
});
const archivo = Archivo({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-pair-archivo" });

/** The variable classes for every site face, for the site's page wrapper. */
export const siteFontClasses = [
  newsreader,
  syne,
  plexCondensed,
  inter,
  fraunces,
  manrope,
  space,
  barlowCondensed,
  barlow,
  plexMono,
  plexSans,
  archivo,
]
  .map((f) => f.variable)
  .join(" ");
