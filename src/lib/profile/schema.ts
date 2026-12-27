import { z } from "zod";
import { capturableUrl, githubRepo } from "@/lib/capture/address";
import {
  ARTWORKS,
  FOOTER_LAYOUTS,
  HEADER_LAYOUTS,
  HERO_ENTER,
  HERO_LAYOUTS,
  HERO_SURFACES,
  SECTION_STYLE,
  keysOf,
  type SectionStyle,
} from "./site-options";

/**
 * The profile document. One per user, stored as JSON.
 * The public page, the PDF, the vCard and the export are all generated from it.
 */

const id = z.string().min(1);
const text = (max: number) => z.string().trim().max(max).default("");

/**
 * The site's content sections, in their default order. Header, hero and footer are not sections:
 * every site has them. Looks are picked in this order, so changing it changes every look in the library.
 */
export const SECTION_KEYS = [
  "projects",
  "experience",
  "highlights",
  "services",
  "testimonials",
  "skills",
  "writing",
  "education",
  "certifications",
  "gallery",
  "compare",
  "video",
  "logos",
  "now",
  "faq",
  "booking",
  "contact",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

/** Sections that do something beyond text. They are sections in every way; the editor only lists them apart. */
export const WIDGET_KEYS = [
  "gallery",
  "compare",
  "video",
  "logos",
  "now",
  "faq",
  "booking",
] as const satisfies readonly SectionKey[];

/** The sections that existed before the site model; stored view lists only ever name these. */
const LEGACY_SECTION_KEYS = [
  "highlights",
  "experience",
  "projects",
  "services",
  "testimonials",
  "skills",
  "education",
  "certifications",
] as const;

const SHOWN_BY_DEFAULT: SectionKey[] = ["projects", "experience", "contact"];
/** A new site also has its key numbers, right under the introduction. An empty section doesn't show. */
const NEW_SITE_SHOWS: SectionKey[] = ["highlights", ...SHOWN_BY_DEFAULT];
const NEW_SITE_ORDER: SectionKey[] = ["highlights", ...SECTION_KEYS.filter((k) => k !== "highlights")];

export const SECTION_LABELS: Record<SectionKey, string> = {
  projects: "Projects and case studies",
  experience: "Experience",
  highlights: "Highlights",
  services: "Services and rates",
  testimonials: "Testimonials",
  skills: "Skills and tools",
  writing: "Writing and talks",
  education: "Education",
  certifications: "Certifications",
  gallery: "Gallery",
  compare: "Before and after",
  video: "Video",
  logos: "Logos",
  now: "Working on now",
  faq: "Questions and answers",
  booking: "Booking link",
  contact: "Contact",
};

/** Each section's layouts; the first is the default. Every layout works under every theme. */
export const SECTION_LAYOUTS = {
  projects: ["grid", "showcase", "stack", "feature", "index", "rail", "steps"],
  experience: ["timeline", "compact", "roles", "companies", "scale"],
  highlights: ["stats", "inline", "counter"],
  services: ["cards", "list"],
  testimonials: ["quotes", "grid", "wall"],
  skills: ["tags", "columns", "wall"],
  writing: ["cards", "list"],
  education: ["list", "compact"],
  certifications: ["list", "compact"],
  gallery: ["grid", "mosaic", "rail"],
  compare: ["slider", "side"],
  video: ["wide", "grid"],
  logos: ["tiles", "row", "names"],
  now: ["statement", "list"],
  faq: ["accordion", "open"],
  booking: ["banner", "details"],
  contact: ["card", "simple", "address"],
} as const satisfies Record<SectionKey, readonly [string, ...string[]]>;
export type SectionLayout<K extends SectionKey = SectionKey> = (typeof SECTION_LAYOUTS)[K][number];

export const LAYOUT_LABELS: Record<string, string> = {
  grid: "Grid",
  showcase: "Showcase",
  stack: "Case studies",
  timeline: "Timeline",
  compact: "Compact",
  stats: "Big numbers",
  inline: "Inline",
  cards: "Cards",
  list: "List",
  quotes: "Large quotes",
  tags: "Tags",
  columns: "Columns",
  card: "Business card",
  simple: "Simple",
  feature: "Lead project",
  index: "Index list",
  rail: "Sideways row",
  roles: "Side by side",
  companies: "Large companies",
  mosaic: "Mosaic",
  slider: "Slider",
  side: "Two pictures",
  banner: "Large invitation",
  details: "With details",
  counter: "Counting numbers",
  wide: "One per row",
  tiles: "White tiles",
  row: "In a row",
  names: "Names only",
  statement: "Large",
  accordion: "Fold open",
  open: "All open",
  wall: "Set large",
  steps: "Step by step",
  scale: "To scale",
  address: "Large address",
};

export const VIEW_KEYS = ["recruiter", "client"] as const;
export type ViewKey = (typeof VIEW_KEYS)[number];

export const VIEW_LABELS: Record<ViewKey, string> = {
  recruiter: "Recruiter view",
  client: "Client view",
};

export const TEMPLATE_KEYS = ["minimal", "studio", "ledger"] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export const TEMPLATE_INFO: Record<TemplateKey, { name: string; blurb: string }> = {
  minimal: { name: "Minimal", blurb: "Serif on warm paper. Reads like a well-set letter." },
  studio: { name: "Studio", blurb: "Big type on a deep green field. For visual work." },
  ledger: { name: "Ledger", blurb: "Dense and factual, in a condensed face. For corporate roles." },
};

export const STATUS_OPTIONS = {
  open_to_work: "Open to new roles",
  taking_clients: "Taking new clients",
  both: "Open to roles and clients",
  not_looking: "Not looking right now",
} as const;
export type Status = keyof typeof STATUS_OPTIONS;

export const REMOTE_OPTIONS = {
  any: "Any arrangement",
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
} as const;

export const linkSchema = z.object({
  id,
  label: text(40),
  url: text(500),
});

export const HIGHLIGHTS_MAX = 6;
export const highlightSchema = z.object({
  id,
  value: text(24),
  label: text(120),
});

export const experienceSchema = z.object({
  id,
  company: text(80),
  /** Shown instead of the company name when the role is confidential, e.g. "A Series B fintech". */
  companyDescription: text(80),
  confidential: z.boolean().default(false),
  role: text(80),
  start: text(20),
  end: text(20),
  location: text(80),
  bullets: z.array(text(300)).max(12).default([]),
});

/** A stored image in the media store, by its key. */
const mediaKey = text(200);

export const PROJECT_KINDS = ["site", "repo", "writeup"] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];
/** How each kind is named and explained where an owner picks one. */
export const PROJECT_KIND_INFO: Record<ProjectKind, { label: string; hint: string }> = {
  site: { label: "Live site", hint: "We take a screenshot of it." },
  repo: { label: "GitHub repository", hint: "We show its description and languages." },
  writeup: { label: "Private work", hint: "Describe it; no link or client names needed." },
};

const projectObject = z.object({
  id,
  kind: z.enum(PROJECT_KINDS).default("writeup"),
  title: text(100),
  problem: text(600),
  role: text(200),
  work: text(1200),
  outcome: text(300),
  link: text(500),
  /** An image address pasted before Corpfolio stored images. Kept so no owner loses an image. */
  imageUrl: text(500),
  /** An image the owner uploaded; wins over everything else. */
  imageKey: mediaKey,
  /** The automatic screenshot of a live site. */
  shotKey: mediaKey,
  /** Extra images for a write-up. */
  images: z.array(mediaKey).max(4).default([]),
  repo: z.object({ description: text(400), languages: z.array(text(40)).max(3).default([]) }).prefault({}),
  /** When the screenshot or repository details were last fetched, as an ISO date. */
  capturedAt: text(40),
  tags: z.array(text(30)).max(10).default([]),
  /** Only shown on private share links that allow confidential work. */
  confidential: z.boolean().default(false),
});

/** Older projects have no kind: a GitHub repository link makes a repo, any other link a site, no link a write-up. */
export const projectSchema = z.preprocess((raw) => {
  if (!raw || typeof raw !== "object" || "kind" in raw) return raw;
  const link = typeof (raw as { link?: unknown }).link === "string" ? (raw as { link: string }).link.trim() : "";
  const url = capturableUrl(link);
  const kind: ProjectKind = url && githubRepo(url) ? "repo" : link ? "site" : "writeup";
  return { ...raw, kind };
}, projectObject);

export const writingSchema = z.object({
  id,
  url: text(500),
  title: text(160),
  description: text(300),
  /** Where it was published, e.g. "Medium" or "JSConf India". */
  source: text(80),
  imageKey: mediaKey,
  capturedAt: text(40),
});

export const serviceSchema = z.object({
  id,
  name: text(80),
  description: text(400),
  startingPrice: text(40),
  turnaround: text(40),
});

export const testimonialSchema = z.object({
  id,
  quote: text(600),
  name: text(80),
  role: text(80),
  company: text(80),
});

export const educationSchema = z.object({
  id,
  school: text(120),
  degree: text(120),
  start: text(20),
  end: text(20),
});

export const certificationSchema = z.object({
  id,
  name: text(120),
  issuer: text(120),
  year: text(10),
});

/** A stored picture's size, so the page can hold its place while it loads. 0 when it isn't known. */
const pixels = z.number().int().min(0).max(20_000).default(0).catch(0);

export const GALLERY_MAX = 24;
export const gallerySchema = z.object({
  id,
  imageKey: mediaKey,
  caption: text(160),
  width: pixels,
  height: pixels,
});

export const comparisonSchema = z.object({
  id,
  title: text(100),
  note: text(400),
  beforeKey: mediaKey,
  afterKey: mediaKey,
  beforeLabel: text(24),
  afterLabel: text(24),
  /** The size of the "after" picture; both are shown in its shape. */
  width: pixels,
  height: pixels,
});

/** A link to the owner's own booking page, such as Cal.com or Calendly. Always a link, never their code. */
export const bookingSchema = z
  .object({
    url: text(500),
    button: text(40),
    intro: text(200),
    length: text(40),
    place: text(60),
    hours: text(100),
  })
  .prefault({});

/** A video on the site it is hosted on. The page shows the owner's cover and links there; it never plays here. */
export const videoSchema = z.object({
  id,
  url: text(500),
  title: text(120),
  note: text(300),
  length: text(20),
  imageKey: mediaKey,
  capturedAt: text(40),
});

/** A company, client or publication, by its logo, its name or both. */
export const logoSchema = z.object({
  id,
  name: text(60),
  imageKey: mediaKey,
  url: text(500),
});

export const nowSchema = z.object({
  id,
  title: text(140),
  note: text(300),
  since: text(40),
  url: text(500),
});

export const faqSchema = z.object({
  id,
  question: text(160),
  answer: text(1000),
});

/**
 * A view hides some sections of the one site; it never reorders them.
 * Records saved before the site model stored each view as the list of sections it showed.
 */
const viewSchema = z.preprocess(
  (raw) => {
    if (!Array.isArray(raw)) return raw;
    const legacy = z.array(z.enum(LEGACY_SECTION_KEYS)).safeParse(raw);
    if (!legacy.success) return { hidden: raw }; // fails validation below, as before
    return { hidden: LEGACY_SECTION_KEYS.filter((k) => !legacy.data.includes(k)) };
  },
  z.object({ hidden: z.array(z.enum(SECTION_KEYS)).default([]) }),
);

const style = SECTION_STYLE;
/** A section's own design. A choice this version doesn't know falls back to the default, never to a failed load. */
const sectionStyleShape = {
  surface: z.enum(keysOf(style.surface.options)).default("plain").catch("plain"),
  heading: z.enum(keysOf(style.heading.options)).default("above").catch("above"),
  divider: z.enum(keysOf(style.divider.options)).default("line").catch("line"),
  width: z.enum(keysOf(style.width.options)).default("normal").catch("normal"),
  space: z.enum(keysOf(style.space.options)).default("normal").catch("normal"),
  enter: z.enum(keysOf(style.enter.options)).default("none").catch("none"),
};

export const siteSectionSchema = z.object({
  key: z.enum(SECTION_KEYS),
  hidden: z.boolean().default(false),
  layout: z.string().default(""),
  /** The owner's own heading; empty uses the standard one. */
  title: text(60).catch(""),
  /** The picture behind the section when its background is "image". Kept when the background changes. */
  image: mediaKey.catch(""),
  ...sectionStyleShape,
});
export type SiteSection = SectionStyle & {
  key: SectionKey;
  hidden: boolean;
  layout: SectionLayout;
  title: string;
  image: string;
};

/** Puts every section in the list exactly once, in the given order, with a layout that exists. */
function completeSections(input: z.infer<typeof siteSectionSchema>[]): SiteSection[] {
  const seen = new Set<SectionKey>();
  const out: SiteSection[] = [];
  for (const s of input) {
    if (seen.has(s.key)) continue;
    seen.add(s.key);
    const layouts: readonly string[] = SECTION_LAYOUTS[s.key];
    out.push({ ...s, layout: (layouts.includes(s.layout) ? s.layout : layouts[0]) as SectionLayout });
  }
  const isNew = out.length === 0;
  const shown = isNew ? NEW_SITE_SHOWS : SHOWN_BY_DEFAULT;
  for (const key of isNew ? NEW_SITE_ORDER : SECTION_KEYS) {
    if (seen.has(key)) continue;
    const fresh = siteSectionSchema.parse({ key, hidden: !shown.includes(key) });
    out.push({ ...fresh, layout: SECTION_LAYOUTS[key][0] });
  }
  return out;
}

const headerSchema = z
  .object({ layout: z.enum(keysOf(HEADER_LAYOUTS)).default("bar").catch("bar") })
  .prefault({})
  .catch({ layout: "bar" });
const footerSchema = z
  .object({ layout: z.enum(keysOf(FOOTER_LAYOUTS)).default("line").catch("line") })
  .prefault({})
  .catch({ layout: "line" });
const heroObject = z.object({
  layout: z.enum(keysOf(HERO_LAYOUTS)).default("standard").catch("standard"),
  surface: z.enum(HERO_SURFACES).default("plain").catch("plain"),
  space: sectionStyleShape.space,
  enter: z.enum(keysOf(HERO_ENTER)).default("none").catch("none"),
  /** The owner's photo, or the picture a cover introduction shows. */
  image: mediaKey.catch(""),
});
const heroSchema = heroObject.prefault({}).catch(() => heroObject.parse({}));
export type SiteHero = z.infer<typeof heroSchema>;

const siteSchema = z
  .object({
    header: headerSchema,
    hero: heroSchema,
    footer: footerSchema,
    /** The sculpture the site wears: in its introduction, behind sections, and on projects with no picture. */
    art: z
      .enum(["none", ...keysOf(ARTWORKS)])
      .default("none")
      .catch("none"),
    sections: z.array(z.unknown()).default([]),
  })
  .transform(({ sections, ...frame }) => ({
    ...frame,
    sections: completeSections(
      sections.flatMap((s) => {
        const r = siteSectionSchema.safeParse(s);
        return r.success ? [r.data] : []; // an unknown section key is dropped, not fatal
      }),
    ),
  }))
  .prefault({});

/**
 * A record saved before the site model has no `site`. Build one from what it had: the old recruiter
 * order first, then the client view's extra sections, so the page keeps its shape. Contact is new and on;
 * highlights is on only for owners who wrote some.
 */
function legacySite(raw: Record<string, unknown>) {
  const views = (raw.views ?? {}) as { recruiter?: unknown; client?: unknown };
  const listed = (v: unknown) =>
    Array.isArray(v) ? v.filter((k): k is SectionKey => (SECTION_KEYS as readonly string[]).includes(k)) : [];
  const hasViews = Array.isArray(views.recruiter) || Array.isArray(views.client);
  if (!hasViews) return undefined; // a brand-new profile gets the default site
  const order = [...new Set([...listed(views.recruiter), ...listed(views.client)])];
  const hasHighlights = Array.isArray(raw.highlights) && raw.highlights.length > 0;
  const sections = [...order, ...SECTION_KEYS.filter((k) => !order.includes(k))].map((key) => ({
    key,
    hidden: key === "highlights" ? !hasHighlights : key === "contact" ? false : !order.includes(key),
    layout: SECTION_LAYOUTS[key][0],
  }));
  return { sections };
}

export const SETUP_STEPS = ["import", "work", "done"] as const;
export type SetupStepName = (typeof SETUP_STEPS)[number];

/** Business card styling. Presets only, so every choice still prints a readable card with a scannable QR. */
export const CARD_STOCK_KEYS = ["white", "stone", "black", "navy", "forest", "oxblood", "custom"] as const;
export type CardStock = (typeof CARD_STOCK_KEYS)[number];
export const CARD_STOCKS: Record<Exclude<CardStock, "custom">, { label: string; color: string }> = {
  white: { label: "White", color: "#ffffff" },
  stone: { label: "Stone", color: "#e7e5e4" },
  black: { label: "Black", color: "#111111" },
  navy: { label: "Navy", color: "#14243f" },
  forest: { label: "Forest", color: "#16382c" },
  oxblood: { label: "Oxblood", color: "#4b1621" },
};
export const CARD_FONT_KEYS = ["sans", "serif", "condensed"] as const;
export type CardFont = (typeof CARD_FONT_KEYS)[number];
export const CARD_FONT_LABELS: Record<CardFont, string> = { sans: "Modern", serif: "Classic", condensed: "Condensed" };
export const CARD_LAYOUT_KEYS = ["classic", "minimal"] as const;
export type CardLayout = (typeof CARD_LAYOUT_KEYS)[number];
export const CARD_LAYOUT_LABELS: Record<CardLayout, { name: string; blurb: string }> = {
  classic: { name: "QR on the front", blurb: "Name, contact lines and QR on one side." },
  minimal: { name: "QR on the back", blurb: "Just your name on the front. Contact and QR on the back." },
};

export const cardStyleSchema = z
  .object({
    stock: z.enum(CARD_STOCK_KEYS).default("white"),
    /** Used when stock is "custom". */
    custom: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i, "Pick a colour")
      .default("#1f3a5f"),
    font: z.enum(CARD_FONT_KEYS).default("sans"),
    layout: z.enum(CARD_LAYOUT_KEYS).default("classic"),
  })
  .prefault({});
export type CardStyle = z.infer<typeof cardStyleSchema>;

/** A strict #rrggbb colour. Theme colours go into a style attribute, so nothing looser is accepted. */
const hexColor = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, "Pick a colour")
  .transform((c) => c.toLowerCase());

/** The curated font pairings a site can use instead of its theme's own face. Faces live in the site's font modules. */
export const FONT_PAIRING_KEYS = [
  "newsreader-inter",
  "fraunces",
  "archivo",
  "space-grotesk",
  "barlow-condensed",
  "plex-mono",
] as const;
export type FontPairingKey = (typeof FONT_PAIRING_KEYS)[number];
export const DESIGN_CORNERS = ["square", "soft"] as const;
export const DESIGN_DENSITIES = ["airy", "compact"] as const;
export const HEADING_WEIGHTS = ["regular", "bold", "heavy"] as const;
export type HeadingWeight = (typeof HEADING_WEIGHTS)[number];

/**
 * The owner's changes to their starter theme. Empty means "the theme as it is". Colours and font are
 * cleared when the owner picks another starter theme; corners, density and heading weight carry over.
 */
export const designSchema = z
  .object({
    colors: z.object({ bg: hexColor.optional(), ink: hexColor.optional(), accent: hexColor.optional() }).prefault({}),
    font: z.enum(FONT_PAIRING_KEYS).optional(),
    corners: z.enum(DESIGN_CORNERS).default("square"),
    density: z.enum(DESIGN_DENSITIES).default("airy"),
    headingWeight: z.enum(HEADING_WEIGHTS).optional(),
  })
  .prefault({});
export type SiteDesign = z.infer<typeof designSchema>;

/** The most a stored sheet may hold. The sanitiser keeps its output inside these, so a saved record always reads back. */
export const CUSTOM_CSS_LIMITS = { css: 64 * 1024, images: 50, diagnostics: 200, text: 200 } as const;

/**
 * The owner's custom CSS. `source` is what they typed; `css` is the sanitiser's output, the only thing ever
 * served, and only while `version` matches the current sanitiser. Written only by the server's CSS save.
 */
export const customCssSchema = z
  .object({
    source: z
      .string()
      .max(16 * 1024)
      .default(""),
    css: z.string().max(CUSTOM_CSS_LIMITS.css).default(""),
    images: z.array(text(200)).max(CUSTOM_CSS_LIMITS.images).default([]),
    diagnostics: z
      .array(
        z.object({
          line: z.number().int().min(0),
          item: text(CUSTOM_CSS_LIMITS.text),
          reason: text(CUSTOM_CSS_LIMITS.text),
        }),
      )
      .max(CUSTOM_CSS_LIMITS.diagnostics)
      .default([]),
    version: z.number().int().min(0).default(0),
    // On from the start: an owner who writes CSS expects to see it. With no sheet saved, nothing is served.
    enabled: z.boolean().default(true),
  })
  .prefault({});
export type CustomCss = z.infer<typeof customCssSchema>;

/**
 * The design a ready-made look last replaced, so the owner can go back to it long after the Undo has gone.
 * `replacedBy` is the design put in its place: while the site still wears that one untouched, trying another
 * look keeps this one. Written only by the server.
 */
const previousDesignSchema = z
  .object({
    template: z.enum(TEMPLATE_KEYS),
    design: designSchema,
    site: siteSchema,
    replacedBy: z.string().max(4000),
  })
  .nullable()
  .default(null)
  .catch(null);

const profileDataObject = z.object({
  basics: z
    .object({
      name: text(80),
      headline: text(140),
      location: text(80),
      remote: z.enum(["any", "remote", "hybrid", "onsite"]).default("any"),
      status: z.enum(["open_to_work", "taking_clients", "both", "not_looking"]).default("open_to_work"),
      summary: text(800),
      email: text(200),
      phone: text(40),
      /** Phone is hidden from public pages unless this is on. */
      showPhone: z.boolean().default(false),
      photoUrl: text(500),
      links: z.array(linkSchema).max(8).default([]),
    })
    .prefault({}),
  highlights: z.array(highlightSchema).max(HIGHLIGHTS_MAX).default([]),
  experience: z.array(experienceSchema).max(20).default([]),
  projects: z.array(projectSchema).max(12).default([]),
  services: z.array(serviceSchema).max(8).default([]),
  testimonials: z.array(testimonialSchema).max(10).default([]),
  skills: z.array(text(40)).max(40).default([]),
  education: z.array(educationSchema).max(8).default([]),
  certifications: z.array(certificationSchema).max(12).default([]),
  writing: z.array(writingSchema).max(12).default([]),
  gallery: z.array(gallerySchema).max(GALLERY_MAX).default([]),
  compare: z.array(comparisonSchema).max(6).default([]),
  video: z.array(videoSchema).max(6).default([]),
  logos: z.array(logoSchema).max(24).default([]),
  now: z.array(nowSchema).max(5).default([]),
  faq: z.array(faqSchema).max(12).default([]),
  booking: bookingSchema,
  card: cardStyleSchema,
  site: siteSchema,
  design: designSchema,
  customCss: customCssSchema,
  previousDesign: previousDesignSchema,
  /**
   * Where a new owner is in setup: import a PDF, then add work, then the editor. Profiles made
   * before setup existed, and every finished one, are "done".
   */
  setupStep: z.enum(SETUP_STEPS).default("done"),
  views: z
    .object({
      recruiter: viewSchema.default({ hidden: ["services", "testimonials"] }),
      client: viewSchema.default({ hidden: ["experience", "education", "certifications"] }),
    })
    .prefault({}),
  /**
   * Images taken off the profile, and when. They are kept for a day, so Undo or an editor tab
   * opened earlier can still bring them back, then deleted by a later save. Written by the server.
   */
  retiredMedia: z
    .array(z.object({ key: mediaKey, at: text(40) }))
    .max(200)
    .default([]),
});

/** Every stored profile goes through this, so records from before the site model load unchanged. */
export const profileDataSchema = z.preprocess((raw) => {
  if (!raw || typeof raw !== "object" || "site" in raw) return raw;
  const site = legacySite(raw as Record<string, unknown>);
  return site ? { ...raw, site } : raw;
}, profileDataObject);

export type ProfileData = z.infer<typeof profileDataSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Testimonial = z.infer<typeof testimonialSchema>;
export type Highlight = z.infer<typeof highlightSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Certification = z.infer<typeof certificationSchema>;
export type Writing = z.infer<typeof writingSchema>;
export type GalleryImage = z.infer<typeof gallerySchema>;
export type Comparison = z.infer<typeof comparisonSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type Video = z.infer<typeof videoSchema>;
export type Logo = z.infer<typeof logoSchema>;
export type NowItem = z.infer<typeof nowSchema>;
export type Faq = z.infer<typeof faqSchema>;

export function emptyProfileData(): ProfileData {
  return profileDataSchema.parse({});
}

/** A stored profile with its settings. */
export type ProfileRecord = {
  id: string;
  userId: string;
  username: string;
  data: ProfileData;
  template: TemplateKey;
  defaultView: ViewKey;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ShareLink = {
  id: string;
  profileId: string;
  token: string;
  label: string;
  view: ViewKey;
  showConfidential: boolean;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

export type ShareLinkWithStats = ShareLink & {
  openCount: number;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
};

export const RESERVED_USERNAMES = new Set([
  "app",
  "api",
  "auth",
  "login",
  "logout",
  "signup",
  "settings",
  "admin",
  "help",
  "about",
  "pricing",
  "terms",
  "privacy",
  "blog",
  "docs",
  "static",
  "public",
  "assets",
  "_next",
  "preview",
  "demo",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "promise",
  "corpfolio",
  "www",
  "mail",
  "s",
  "not-found",
  "dev",
  "media",
  "opengraph-image",
  "twitter-image",
  "art",
]);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters.")
  .max(30, "Use 30 characters or fewer.")
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    "Use lowercase letters, numbers and hyphens. Start and end with a letter or number.",
  )
  .refine((u) => !RESERVED_USERNAMES.has(u), "That name is reserved. Try another.");
