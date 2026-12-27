/**
 * Every design choice a site offers, as keyed lists: the header, introduction and footer designs, and the
 * options each section can set for itself. The schema stores the keys, the editor lists the labels and the
 * site renders by key, so adding a design means adding an entry here and its markup or CSS.
 *
 * Keys are stored in profiles: never rename or reuse one. The first key of each list is the default, and it
 * is how a site looked before the option existed. A stored key that no longer exists falls back to it.
 */

export const HEADER_LAYOUTS = {
  bar: "Bar",
  band: "Solid band",
  index: "Index",
  over: "Over the introduction",
  follow: "Follows the reader",
} as const;
export type HeaderLayout = keyof typeof HEADER_LAYOUTS;

export const HERO_LAYOUTS = {
  standard: { label: "Statement", hint: "Your name, headline and summary, top to bottom." },
  poster: { label: "Poster", hint: "Your name as large as the page allows." },
  photo: { label: "Portrait", hint: "A photo of you beside your introduction." },
  cover: { label: "Cover image", hint: "One picture across the full width, your name set into it." },
  card: { label: "Business card", hint: "Your card as the centrepiece. Readers can turn it over." },
  strip: { label: "Work strip", hint: "A row of your projects right under your name." },
  resume: { label: "Fact sheet", hint: "Compact, like the top of a résumé." },
  stage: { label: "Sculpture", hint: "Your name across a sculpture, lit in your own colours." },
  career: { label: "Career line", hint: "Your jobs drawn to scale above your name. Readers can move along them." },
} as const;
export type HeroLayout = keyof typeof HERO_LAYOUTS;

/** How the introduction arrives when the page opens. */
export const HERO_ENTER = { none: "None", unveil: "Unveil" } as const;

/**
 * Sculptures made for Corpfolio. Each is stored as light alone, one picture for each of two lamps, and the page
 * colours the lamps with the owner's text and accent colours, so one sculpture never looks the same on two sites.
 * The pictures are in public/art, for dark pages and for pale ones.
 */
export const ARTWORKS = {
  stack: "Stack",
  fins: "Fins",
  gates: "Frames",
  field: "Columns",
  steps: "Stairs",
  slabs: "Slabs",
  cut: "Blocks",
  arcade: "Arcade",
} as const;
export type ArtworkKey = keyof typeof ARTWORKS;

export const FOOTER_LAYOUTS = {
  line: "One line",
  signoff: "Large name",
  band: "Solid band",
} as const;
export type FooterLayout = keyof typeof FOOTER_LAYOUTS;

/** What a section can set for itself, with the label the editor shows for each choice. */
export const SECTION_STYLE = {
  surface: {
    label: "Background",
    options: {
      plain: "Plain",
      tint: "Tinted",
      invert: "Inverted",
      accent: "Accent",
      image: "Your image",
      art: "Sculpture",
    },
  },
  heading: {
    label: "Heading",
    options: { above: "Above", side: "Beside", large: "Oversized", quiet: "Small" },
  },
  divider: {
    label: "Divider",
    options: { line: "Thin line", heavy: "Heavy line", short: "Short bar", none: "None" },
  },
  width: {
    label: "Width",
    options: { normal: "Normal", narrow: "Narrow", wide: "Wide" },
  },
  space: {
    label: "Spacing",
    options: { normal: "Normal", tight: "Tight", roomy: "Roomy" },
  },
  enter: {
    label: "Movement",
    options: {
      none: "None",
      fade: "Fade in",
      rise: "Slide up",
      reveal: "Wipe open",
      stagger: "One by one",
      unfold: "Unfold",
    },
  },
} as const;
export type StyleOption = keyof typeof SECTION_STYLE;
export type StyleValue<K extends StyleOption> = keyof (typeof SECTION_STYLE)[K]["options"];
export type SectionStyle = { [K in StyleOption]: StyleValue<K> };
export type Surface = StyleValue<"surface">;

export const STYLE_OPTIONS = Object.keys(SECTION_STYLE) as StyleOption[];

/** The introduction's own background: an image behind it is the cover layout's job. */
export const HERO_SURFACES = ["plain", "tint", "invert", "accent"] as const satisfies readonly Surface[];
export type HeroSurface = (typeof HERO_SURFACES)[number];

/** A list's keys, for zod's enum, with the default first. */
export const keysOf = <T extends object>(list: T) => Object.keys(list) as [keyof T & string, ...(keyof T & string)[]];
