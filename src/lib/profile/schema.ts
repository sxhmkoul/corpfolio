import { z } from "zod";

/**
 * The profile document. One per user, stored as JSON.
 * The public page, the PDF, the vCard and the export are all generated from it.
 */

const id = z.string().min(1);
const text = (max: number) => z.string().trim().max(max).default("");

export const SECTION_KEYS = [
  "highlights",
  "experience",
  "projects",
  "services",
  "testimonials",
  "skills",
  "education",
  "certifications",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  highlights: "Highlights",
  experience: "Experience",
  projects: "Projects and case studies",
  services: "Services",
  testimonials: "Testimonials",
  skills: "Skills",
  education: "Education",
  certifications: "Certifications",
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
  minimal: { name: "Minimal", blurb: "Text first. Reads like a well-set letter." },
  studio: { name: "Studio", blurb: "Big type and images, for visual work." },
  ledger: { name: "Ledger", blurb: "Dense and factual, for corporate roles." },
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

export const projectSchema = z.object({
  id,
  title: text(100),
  problem: text(600),
  role: text(200),
  work: text(1200),
  outcome: text(300),
  link: text(500),
  imageUrl: text(500),
  tags: z.array(text(30)).max(10).default([]),
  /** Only shown on private share links that allow confidential work. */
  confidential: z.boolean().default(false),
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

const viewSections = z.array(z.enum(SECTION_KEYS));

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

export const profileDataSchema = z.object({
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
  highlights: z.array(highlightSchema).max(3).default([]),
  experience: z.array(experienceSchema).max(20).default([]),
  projects: z.array(projectSchema).max(12).default([]),
  services: z.array(serviceSchema).max(8).default([]),
  testimonials: z.array(testimonialSchema).max(10).default([]),
  skills: z.array(text(40)).max(40).default([]),
  education: z.array(educationSchema).max(8).default([]),
  certifications: z.array(certificationSchema).max(12).default([]),
  card: cardStyleSchema,
  views: z
    .object({
      recruiter: viewSections.default([
        "highlights",
        "experience",
        "projects",
        "skills",
        "education",
        "certifications",
      ]),
      client: viewSections.default(["highlights", "services", "projects", "testimonials", "skills"]),
    })
    .prefault({}),
});

export type ProfileData = z.infer<typeof profileDataSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Testimonial = z.infer<typeof testimonialSchema>;
export type Highlight = z.infer<typeof highlightSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Certification = z.infer<typeof certificationSchema>;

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
