import { IBM_Plex_Sans_Condensed, Inter, Newsreader, Syne } from "next/font/google";

/** App interface: Inter, shadcn/ui's Vega face. Exposed as --font-sans for Tailwind's font-sans. */
export const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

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
