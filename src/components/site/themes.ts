import type { CSSProperties } from "react";
import { newsreader, plexCondensed, syne } from "@/lib/fonts";
import type { TemplateKey } from "@/lib/profile/schema";

/**
 * A theme is a set of CSS variables on the site root: colours, faces and the hero's type. Section
 * layouts read only these variables, so any layout works under any theme. The three themes keep the
 * colours and faces of the original Minimal, Studio and Ledger designs. Names and blurbs are TEMPLATE_INFO.
 */
export type Theme = { fonts: string; vars: CSSProperties };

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
      "--site-display-weight": "600",
      "--site-display-tracking": "-0.01em",
      "--site-hero-size": "clamp(2.25rem, 4.5vw, 3.25rem)",
      "--site-hero-leading": "1.05",
      "--site-max": "72rem",
      "--site-body-size": "1.0625rem",
    }),
  },
};
