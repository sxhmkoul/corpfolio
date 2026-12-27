import { SECTION_KEYS, designSchema, type ProfileData, type SectionKey, type SectionLayout } from "./schema";
import type { FontPairingKey, HeadingWeight, TemplateKey } from "./schema";
import type { SiteLook } from "./site-look";
import { STYLE_OPTIONS } from "./site-options";
import type { ArtworkKey, FooterLayout, HeaderLayout, HeroLayout, HeroSurface, SectionStyle } from "./site-options";
import { careerOf } from "./career";
import { hasContent } from "./views";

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
  survey: { bg: "#e9eef0", ink: "#10181c", accent: "#c22a0c" },
  night: { bg: "#0b0e11", ink: "#eef1f2", accent: "#ff6a3d" },
} as const satisfies Record<string, Colors>;
export type PaletteKey = keyof typeof PALETTES;

type Recipe = {
  name: string;
  /** One line for the library. */
  blurb: string;
  /** What `fits` asks for, in the owner's words: "It needs …". */
  needs?: string;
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
  /** The sculptures it may wear. A look without any takes the sculpture off. */
  art?: ArtworkKey[];
  /** Every section's design, unless `sections` says otherwise. */
  base: Partial<SectionStyle>;
  sections: Partial<Record<SectionKey, SectionLook[]>>;
};

type Facts = { photo: boolean; pictures: number; dated: boolean };

export const RECIPES: Record<string, Recipe> = {
  monument: {
    name: "Monument",
    blurb: "Your name across a sculpture, lit in your own colours. It needs no pictures of yours.",
    template: "studio",
    palettes: ["navy", "forest", "oxblood", "cobalt", "plum", "ink", "stone", "steel", "white", "sage"],
    fonts: ["archivo", "space-grotesk", "fraunces", "barlow-condensed"],
    weights: ["bold"],
    density: "airy",
    header: ["over"],
    hero: [{ layout: "stage" }],
    footer: ["signoff"],
    art: ["stack", "gates", "field", "arcade", "fins", "cut", "slabs", "steps"],
    base: { heading: "large", divider: "none", enter: "unfold" },
    sections: {
      highlights: [
        { layout: "counter", heading: "quiet" },
        { layout: "counter", heading: "quiet", surface: "tint" },
      ],
      projects: [{ layout: "feature" }, { layout: "showcase" }, { layout: "feature", width: "wide" }],
      experience: [
        { layout: "companies", surface: "tint" },
        { layout: "companies" },
        { layout: "roles", surface: "tint" },
      ],
      services: [{ layout: "list" }, { layout: "cards" }],
      testimonials: [{ layout: "wall", surface: "invert", heading: "quiet", space: "roomy" }],
      skills: [{ layout: "wall", heading: "quiet" }],
      education: [{ layout: "list", heading: "side" }],
      certifications: [{ layout: "list", heading: "side" }],
      gallery: [{ layout: "mosaic", width: "wide" }, { layout: "rail" }],
      video: [{ layout: "wide" }],
      logos: [{ layout: "names", heading: "quiet" }],
      now: [{ layout: "statement", surface: "accent", heading: "quiet" }],
      faq: [{ layout: "accordion", heading: "side" }],
      booking: [{ layout: "banner", surface: "accent" }],
      contact: [{ layout: "card", surface: "art", space: "roomy" }],
    },
  },
  measured: {
    name: "Measured",
    blurb: "A line draws your page, then runs along your career, to scale. Readers can move it.",
    needs: "a job in your experience with the dates you were there",
    fits: (f) => f.dated,
    template: "studio",
    palettes: ["survey", "cobalt", "night", "white", "forest", "steel", "navy", "oxblood"],
    fonts: ["archivo", "space-grotesk", "barlow-condensed", "plex-mono"],
    weights: ["regular", "bold", undefined],
    density: "airy",
    header: ["follow"],
    hero: [{ layout: "career" }],
    footer: ["line"],
    base: { heading: "above", divider: "line", enter: "unfold" },
    sections: {
      highlights: [{ layout: "counter", heading: "quiet" }],
      projects: [{ layout: "steps", heading: "large" }],
      experience: [
        { layout: "scale", heading: "large", surface: "invert" },
        { layout: "scale", heading: "large", surface: "tint" },
      ],
      services: [{ layout: "list", heading: "side" }],
      testimonials: [{ layout: "wall", heading: "quiet" }],
      skills: [{ layout: "wall", heading: "quiet" }],
      education: [{ layout: "list", heading: "side" }],
      certifications: [{ layout: "list", heading: "side" }],
      writing: [{ layout: "list", heading: "side" }],
      gallery: [{ layout: "mosaic", width: "wide" }, { layout: "rail" }],
      video: [{ layout: "wide" }],
      logos: [{ layout: "names", heading: "quiet" }],
      now: [{ layout: "statement", surface: "tint", heading: "quiet" }],
      faq: [{ layout: "accordion", heading: "side" }],
      booking: [{ layout: "banner", surface: "tint" }],
      contact: [{ layout: "address", heading: "quiet", surface: "accent" }],
    },
  },
  broadsheet: {
    name: "Broadsheet",
    blurb: "Quiet and typographic, with headings set in the margin.",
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
    blurb: "Your name as large as the page allows, over bold colour.",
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
    blurb: "Pictures first, edge to edge. Words stay out of the way.",
    needs: "a picture on one of your projects",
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
    blurb: "Dense and factual, like a well-kept file.",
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
    blurb: "Your business card opens the page. Readers can turn it over.",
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
    blurb: "Solid bands of colour, one to a section.",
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
    blurb: "Compact and technical, with an index across the top.",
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
    blurb: "A photo of you beside your introduction.",
    needs: "a photo of you in your introduction",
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
export type Arrangement = Pick<Site, "header" | "footer" | "art"> & {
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
  const { layout, surface, space, enter } = site.hero;
  return {
    header: site.header,
    footer: site.footer,
    art: site.art,
    hero: { layout, surface, space, enter },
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
    art: a.art,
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
  const facts = factsOf(data);
  const next = numbers(seed);
  const pick: Pick1 = (list) => list[Math.floor(next() * list.length)]!;
  const key = pick(Object.keys(RECIPES).filter((k) => k !== not && (RECIPES[k]!.fits?.(facts) ?? true)));
  return dress(data, key, pick);
}

/** One look in the library: a recipe, which of its versions, and the colours it is in. */
export type LookChoice = { recipe: string; version: number; palette: PaletteKey };
export const LOOK_VERSIONS = 12;

/** The version of a recipe an owner is shown first. It differs between owners, so the library doesn't make twins. */
export function firstChoice(owner: string, recipe: string): LookChoice {
  const { palettes } = RECIPES[recipe]!;
  return { recipe, version: 0, palette: palettes[Math.floor(numbers(`${owner}:${recipe}`)() * palettes.length)]! };
}

/** What a new site shows, from the top. A part with nothing in it stays off the page until the owner fills it. */
const FIRST_SECTIONS: readonly SectionKey[] = [
  "highlights",
  "projects",
  "experience",
  "services",
  "testimonials",
  "skills",
];

/** A new owner's site: the Monument look, which needs none of their pictures, in colours of their own. */
export function firstSite(data: ProfileData, owner: string, choice = firstChoice(owner, "monument")) {
  const { look, arrangement } = chosenLook(data, owner, choice);
  const site = applyArrangement(data.site, arrangement);
  const filled = SECTION_KEYS.filter((k) => k !== "contact" && !FIRST_SECTIONS.includes(k) && hasContent(data, k));
  const shown: SectionKey[] = [...FIRST_SECTIONS, ...filled, "contact"];
  const sections = [
    ...shown.map((key) => ({ ...site.sections.find((s) => s.key === key)!, hidden: false })),
    ...site.sections.filter((s) => !shown.includes(s.key)).map((s) => ({ ...s, hidden: true })),
  ];
  return { template: look.template, data: { ...data, design: look.design, site: { ...site, sections } } };
}

/** Whether the owner's content can fill a recipe, like a portrait that needs a photo. */
export const canFill = (data: ProfileData, recipe: string) => RECIPES[recipe]?.fits?.(factsOf(data)) ?? true;

/** Reads a choice sent by the browser. Null for a recipe, version or colours that don't go together. */
export function parseChoice(input: unknown): LookChoice | null {
  const { recipe, version, palette } = (input ?? {}) as Partial<Record<keyof LookChoice, unknown>>;
  if (typeof recipe !== "string" || !Object.hasOwn(RECIPES, recipe)) return null;
  if (!Number.isInteger(version) || (version as number) < 0 || (version as number) >= LOOK_VERSIONS) return null;
  if (!(RECIPES[recipe]!.palettes as unknown[]).includes(palette)) return null;
  return { recipe, version: version as number, palette: palette as PaletteKey };
}

/**
 * The look for a choice. Each version moves every option on by one, so the next version always looks
 * different, and where the options start depends on the owner.
 */
export function chosenLook(data: ProfileData, owner: string, { recipe, version, palette }: LookChoice): MadeLook {
  const next = numbers(`${owner}:${recipe}:options`);
  const made = dress(data, recipe, (list) => list[(Math.floor(next() * list.length) + version) % list.length]!);
  return {
    ...made,
    look: { ...made.look, design: { ...made.look.design, colors: { ...PALETTES[palette] } } },
  };
}

/** A whole design as one line of text, to tell whether two are the same whatever the content and its order. */
export const designText = ({ look, arrangement: { sections, ...rest } }: Pick<MadeLook, "look" | "arrangement">) =>
  JSON.stringify([
    look.template,
    designSchema.parse(look.design),
    rest.header.layout,
    rest.footer.layout,
    rest.hero.layout,
    rest.hero.surface,
    rest.hero.space,
    SECTION_KEYS.map((k) => [sections[k].layout, ...STYLE_OPTIONS.map((o) => sections[k][o])]),
    // Only when set, so a design stored before these existed still reads the same.
    ...(rest.art === "none" && rest.hero.enter === "none" ? [] : [rest.art, rest.hero.enter]),
  ]);

/** The library choice a site is wearing now, or null once the owner has changed anything about it. */
export function choiceInUse(data: ProfileData, owner: string, look: SiteLook): LookChoice | null {
  const now = designText({ look, arrangement: arrangementOf(data.site) });
  for (const recipe of Object.keys(RECIPES))
    for (const palette of RECIPES[recipe]!.palettes)
      for (let version = 0; version < LOOK_VERSIONS; version++) {
        const choice = { recipe, version, palette };
        if (designText(chosenLook(data, owner, choice)) === now) return choice;
      }
  return null;
}

type Pick1 = <T>(list: readonly T[]) => T;

function factsOf(data: ProfileData): Facts {
  const projects = data.projects.filter((p) => !p.confidential);
  return {
    photo: Boolean(data.site.hero.image),
    pictures: projects.filter((p) => p.imageKey || (p.kind === "site" && p.shotKey)).length,
    // Any time later than every job will do: it only asks whether there are dates to draw.
    dated: careerOf(data.experience, Infinity).length > 0,
  };
}

/** Fills a recipe in: `pick` settles each of its options, in a fixed order so a seed keeps giving the same look. */
function dress(data: ProfileData, key: string, pick: Pick1): MadeLook {
  const facts = factsOf(data);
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
      hero: {
        layout: hero.layout,
        surface: hero.surface ?? "plain",
        space: "normal",
        enter: hero.layout === "stage" || hero.layout === "career" ? "unveil" : "none",
      },
      art: r.art ? pick(r.art) : "none", // picked last, so looks made before sculptures existed stay the same
      sections,
    },
  };
}
