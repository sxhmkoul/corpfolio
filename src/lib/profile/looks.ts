import { SECTION_KEYS, designSchema, type ProfileData, type SectionKey, type SectionLayout } from "./schema";
import type { FontPairingKey, HeadingWeight, TemplateKey } from "./schema";
import type { SiteLook } from "./site-look";
import type { FooterLayout, HeaderLayout, HeroLayout, HeroSurface, SectionStyle } from "./site-options";

/**
 * Finished looks. Each recipe is a set of choices that belong together: a starter theme, colours, fonts, the
 * header, introduction and footer, and a design for every section. Within a recipe the seed picks between a
 * few options that all work with the rest, so two owners given the same recipe still rarely match.
 *
 * A look never touches content: section order, hidden sections, headings and pictures stay as they are.
 */

type Site = ProfileData["site"];
type Colors = { bg: string; ink: string; accent: string };
type SectionLook = Partial<SectionStyle> & { layout?: SectionLayout };

/** Colours every look draws from. Text reads at 7:1 or better on each background (looks.test.ts). */
export const PALETTES = {
  white: { bg: "#ffffff", ink: "#111111", accent: "#0b3d91" },
  chalk: { bg: "#f1f4f3", ink: "#14201b", accent: "#1c6650" },
  steel: { bg: "#dfe5ea", ink: "#17212b", accent: "#0b4f7a" },
  sage: { bg: "#d5e0d1", ink: "#17241a", accent: "#2a5732" },
  stone: { bg: "#e4e2de", ink: "#1c1b1a", accent: "#7d1a22" },
  butter: { bg: "#f2cf5b", ink: "#17150d", accent: "#17150d" },
  ink: { bg: "#10151c", ink: "#e9edf2", accent: "#8fb8ff" },
  navy: { bg: "#0e1f3d", ink: "#e8edf5", accent: "#f2c14e" },
  forest: { bg: "#0f3d33", ink: "#eaf0ec", accent: "#e9b44c" },
  oxblood: { bg: "#3a0f16", ink: "#f6e9e7", accent: "#f0b8a0" },
  plum: { bg: "#241a2e", ink: "#efe9f3", accent: "#c9a7ea" },
  cobalt: { bg: "#14349c", ink: "#ffffff", accent: "#ffd84d" },
} as const satisfies Record<string, Colors>;
type PaletteKey = keyof typeof PALETTES;

type Recipe = {
  name: string;
  /** What the owner's profile needs before this look has anything to show. */
  fits?: (facts: Facts) => boolean;
  template: TemplateKey;
  palettes: PaletteKey[];
  /** undefined keeps the starter theme's own typeface. */
  fonts: (FontPairingKey | undefined)[];
  weights: (HeadingWeight | undefined)[];
  density: "airy" | "compact";
  header: HeaderLayout[];
  hero: { layout: HeroLayout; surface?: HeroSurface }[];
  footer: FooterLayout[];
  /** Every section's design, unless `sections` says otherwise. */
  base: Partial<SectionStyle>;
  sections: Partial<Record<SectionKey, SectionLook[]>>;
};

type Facts = { photo: boolean; pictures: number };

export const RECIPES: Record<string, Recipe> = {
  broadsheet: {
    name: "Broadsheet",
    template: "minimal",
    palettes: ["white", "chalk", "stone", "steel"],
    fonts: [undefined, "newsreader-inter", "fraunces"],
    weights: [undefined, "regular"],
    density: "airy",
    header: ["bar", "index"],
    hero: [{ layout: "standard" }, { layout: "resume" }],
    footer: ["line", "signoff"],
    base: { heading: "side" },
    sections: {
      faq: [{ layout: "open" }],
      now: [{ layout: "list" }],
      logos: [{ layout: "names" }],
      booking: [{ layout: "details" }],
      projects: [
        { layout: "index" },
        { layout: "showcase", heading: "above" },
        { layout: "feature", heading: "above" },
        { layout: "stack", enter: "fade" },
      ],
      experience: [{ layout: "timeline" }, { layout: "companies" }],
      testimonials: [{ layout: "quotes", surface: "tint" }],
      contact: [{ layout: "simple", surface: "invert" }, { layout: "card" }],
    },
  },
  poster: {
    name: "Poster",
    template: "studio",
    palettes: ["forest", "cobalt", "oxblood", "butter", "white"],
    fonts: [undefined, "archivo", "space-grotesk"],
    weights: ["heavy", "bold"],
    density: "airy",
    header: ["bar", "band"],
    hero: [{ layout: "poster" }, { layout: "poster", surface: "accent" }],
    footer: ["signoff"],
    base: { heading: "large", divider: "heavy" },
    sections: {
      highlights: [{ layout: "stats", surface: "invert", divider: "none" }, { layout: "counter" }],
      video: [{ layout: "wide" }],
      logos: [{ layout: "names" }, { layout: "tiles" }],
      now: [{ layout: "statement", surface: "tint" }],
      gallery: [{ layout: "mosaic", width: "wide" }, { layout: "rail" }],
      booking: [{ layout: "banner", surface: "tint" }],
      projects: [
        { layout: "feature", enter: "reveal" },
        { layout: "showcase", enter: "rise" },
      ],
      experience: [{ layout: "companies" }, { layout: "roles", surface: "tint" }],
      contact: [{ layout: "simple", surface: "accent", divider: "none" }, { layout: "card" }],
    },
  },
  gallery: {
    name: "Gallery",
    fits: (f) => f.pictures >= 1,
    template: "studio",
    palettes: ["ink", "white", "plum", "stone"],
    fonts: ["space-grotesk", "archivo", "fraunces"],
    weights: ["bold", "regular"],
    density: "airy",
    header: ["bar"],
    hero: [{ layout: "cover" }, { layout: "strip" }],
    footer: ["band", "line"],
    base: { heading: "quiet", divider: "none" },
    sections: {
      video: [
        { layout: "wide", width: "wide" },
        { layout: "grid", width: "wide" },
      ],
      logos: [{ layout: "row" }, { layout: "tiles" }],
      gallery: [
        { layout: "mosaic", width: "wide" },
        { layout: "grid", width: "wide", enter: "stagger" },
      ],
      projects: [
        { layout: "feature", width: "wide", enter: "rise" },
        { layout: "grid", width: "wide", enter: "stagger" },
        { layout: "showcase", width: "wide" },
      ],
      experience: [{ layout: "compact", surface: "tint" }, { layout: "roles" }],
      testimonials: [{ layout: "quotes", surface: "invert", space: "roomy" }],
      contact: [{ layout: "card" }],
    },
  },
  dossier: {
    name: "Dossier",
    template: "ledger",
    palettes: ["white", "steel", "chalk", "navy"],
    fonts: [undefined, "plex-mono", "barlow-condensed"],
    weights: ["bold", undefined],
    density: "compact",
    header: ["index", "band"],
    hero: [{ layout: "resume" }, { layout: "resume", surface: "tint" }],
    footer: ["band", "line"],
    base: { heading: "side", divider: "heavy", space: "tight" },
    sections: {
      faq: [{ layout: "open" }],
      now: [{ layout: "list" }],
      booking: [{ layout: "details" }],
      projects: [
        { layout: "stack" },
        { layout: "index" },
        { layout: "showcase" },
        { layout: "feature", heading: "above" },
      ],
      experience: [{ layout: "timeline" }, { layout: "roles" }],
      highlights: [{ layout: "stats", surface: "accent", divider: "none", heading: "side" }],
      skills: [{ layout: "columns" }],
      contact: [{ layout: "simple" }],
    },
  },
  callingCard: {
    name: "Calling card",
    template: "minimal",
    palettes: ["steel", "sage", "navy", "oxblood", "stone"],
    fonts: ["fraunces", "newsreader-inter", "archivo"],
    weights: ["regular", "bold"],
    density: "airy",
    header: ["bar"],
    hero: [{ layout: "card" }, { layout: "card", surface: "tint" }],
    footer: ["band"],
    base: { heading: "above", divider: "short" },
    sections: {
      booking: [{ layout: "banner" }],
      projects: [
        { layout: "grid", enter: "stagger" },
        { layout: "index" },
        { layout: "feature", enter: "fade" },
        { layout: "rail" },
      ],
      experience: [{ layout: "roles", surface: "tint" }, { layout: "companies" }],
      contact: [{ layout: "simple", surface: "accent", divider: "none" }],
    },
  },
  blocks: {
    name: "Blocks",
    template: "ledger",
    palettes: ["white", "butter", "cobalt", "sage", "forest"],
    fonts: ["archivo", "barlow-condensed", "space-grotesk"],
    weights: ["heavy", "bold"],
    density: "airy",
    header: ["band"],
    hero: [
      { layout: "standard", surface: "accent" },
      { layout: "poster", surface: "tint" },
    ],
    footer: ["signoff", "band"],
    base: { heading: "large", divider: "none" },
    sections: {
      highlights: [
        { layout: "stats", surface: "accent" },
        { layout: "counter", surface: "accent" },
      ],
      now: [{ layout: "statement", surface: "invert" }],
      faq: [{ layout: "accordion", surface: "tint" }],
      gallery: [{ layout: "grid", surface: "tint" }, { layout: "rail" }],
      booking: [{ layout: "banner", surface: "accent" }],
      projects: [
        { layout: "showcase", enter: "rise" },
        { layout: "feature", enter: "reveal" },
      ],
      experience: [
        { layout: "roles", surface: "invert" },
        { layout: "companies", surface: "tint" },
      ],
      services: [{ layout: "list", surface: "tint" }],
      contact: [{ layout: "simple", surface: "accent" }],
    },
  },
  workshop: {
    name: "Workshop",
    template: "ledger",
    palettes: ["ink", "chalk", "plum", "butter"],
    fonts: ["plex-mono", "space-grotesk", "barlow-condensed"],
    weights: ["regular", "bold"],
    density: "compact",
    header: ["index"],
    hero: [{ layout: "standard" }, { layout: "poster" }],
    footer: ["line", "band"],
    base: { heading: "side", divider: "short" },
    sections: {
      now: [{ layout: "statement" }, { layout: "list" }],
      video: [{ layout: "grid" }],
      booking: [{ layout: "details" }],
      projects: [
        { layout: "rail", heading: "above" },
        { layout: "grid", enter: "stagger" },
        { layout: "showcase" },
        { layout: "index", enter: "stagger" },
      ],
      experience: [{ layout: "compact" }, { layout: "timeline", surface: "tint", divider: "none" }],
      skills: [{ layout: "columns" }],
      contact: [{ layout: "card" }, { layout: "simple", surface: "accent", divider: "none" }],
    },
  },
  portrait: {
    name: "Portrait",
    fits: (f) => f.photo,
    template: "minimal",
    palettes: ["white", "sage", "ink", "oxblood", "steel"],
    fonts: ["fraunces", "archivo", undefined],
    weights: [undefined, "bold"],
    density: "airy",
    header: ["bar", "band"],
    hero: [{ layout: "photo" }, { layout: "photo", surface: "tint" }],
    footer: ["signoff", "line"],
    base: { heading: "above", divider: "line" },
    sections: {
      highlights: [{ layout: "counter" }, { layout: "stats", surface: "tint" }],
      logos: [{ layout: "names", surface: "tint" }, { layout: "tiles" }],
      gallery: [{ layout: "mosaic" }, { layout: "rail" }],
      booking: [{ layout: "banner", surface: "tint" }],
      projects: [{ layout: "feature", enter: "fade" }, { layout: "showcase" }, { layout: "grid" }],
      experience: [{ layout: "companies" }, { layout: "timeline", heading: "side" }],
      testimonials: [{ layout: "quotes", surface: "invert" }],
      contact: [{ layout: "card" }],
    },
  },
};

/** The design part of a site, without its content: what a look sets and Undo puts back. */
export type Arrangement = Pick<Site, "header" | "footer"> & {
  hero: Omit<Site["hero"], "image">;
  sections: Record<SectionKey, SectionStyle & { layout: SectionLayout }>;
};

const PLAIN: SectionStyle = {
  surface: "plain",
  heading: "above",
  divider: "line",
  width: "normal",
  space: "normal",
  enter: "none",
};

export function arrangementOf(site: Site): Arrangement {
  const { layout, surface, space } = site.hero;
  return {
    header: site.header,
    footer: site.footer,
    hero: { layout, surface, space },
    sections: Object.fromEntries(
      site.sections.map(({ key, layout, surface, heading, divider, width, space, enter }) => [
        key,
        { layout, surface, heading, divider, width, space, enter },
      ]),
    ) as Arrangement["sections"],
  };
}

/** Puts a design on a site as it is now, so content edits made since the design was taken are kept. */
export function applyArrangement(site: Site, a: Arrangement): Site {
  return {
    header: a.header,
    footer: a.footer,
    hero: { ...site.hero, ...a.hero },
    sections: site.sections.map((s) => ({ ...s, ...a.sections[s.key] })),
  };
}

/** A small, stable stream of numbers from a seed (FNV-1a, then mulberry32), so one seed always gives one look. */
function numbers(seed: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export type MadeLook = { recipe: string; name: string; look: SiteLook; arrangement: Arrangement };

/**
 * A finished look for this profile, chosen by the seed from the recipes its content can fill. `not` leaves
 * out the recipe on screen, so asking for another always changes something the owner can see. The index
 * layout prints no pictures, so it is only for owners who have none: a look never hides work it could show.
 */
export function makeLook(data: ProfileData, seed: string, not?: string): MadeLook {
  const projects = data.projects.filter((p) => !p.confidential);
  const facts: Facts = {
    photo: Boolean(data.site.hero.image),
    pictures: projects.filter((p) => p.imageKey || (p.kind === "site" && p.shotKey)).length,
  };
  const next = numbers(seed);
  const pick = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!;

  const key = pick(Object.keys(RECIPES).filter((k) => k !== not && (RECIPES[k]!.fits?.(facts) ?? true)));
  const r = RECIPES[key]!;
  const hero = pick(r.hero.filter((h) => h.layout !== "strip" || facts.pictures >= 2));
  const current = arrangementOf(data.site).sections;
  const sections = Object.fromEntries(
    SECTION_KEYS.map((k) => {
      const options = (r.sections[k] ?? []).filter((o) => o.layout !== "index" || facts.pictures === 0);
      const own = options.length > 0 ? pick(options) : {};
      return [k, { ...PLAIN, ...r.base, layout: current[k].layout, ...own }];
    }),
  ) as Arrangement["sections"];

  return {
    recipe: key,
    name: r.name,
    look: {
      template: r.template,
      design: designSchema.parse({
        colors: PALETTES[pick(r.palettes)],
        font: pick(r.fonts),
        headingWeight: pick(r.weights),
        density: r.density,
        corners: "square",
      }),
    },
    arrangement: {
      header: { layout: pick(r.header) },
      footer: { layout: pick(r.footer) },
      hero: { layout: hero.layout, surface: hero.surface ?? "plain", space: "normal" },
      sections,
    },
  };
}
