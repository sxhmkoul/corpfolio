import { sampleProfile } from "./sample";
import {
  LAYOUT_LABELS,
  profileDataSchema,
  SECTION_KEYS,
  SECTION_LABELS,
  SECTION_LAYOUTS,
  WIDGET_KEYS,
  type ProfileData,
  type SectionKey,
  type SectionLayout,
} from "./schema";
import { careerOf } from "./career";
import { addSection } from "./site-order";
import { FOOTER_LAYOUTS, HEADER_LAYOUTS, HERO_LAYOUTS } from "./site-options";
import type { FooterLayout, HeaderLayout, HeroLayout } from "./site-options";
import { hasContent } from "./views";

/**
 * The library's section designs: every part of a page with every layout it has, and the sample content that
 * stands in where the owner has none, so a design can be seen before it is filled in. Finished looks are in
 * looks.ts. Adding a layout to the site adds it here.
 */

type Site = ProfileData["site"];
export type SitePart = "header" | "hero" | "footer" | SectionKey;
export type PartChoice = { part: SitePart; layout: string };
export type PartLayout = { key: string; label: string; hint?: string };

const isWidget = (key: SectionKey) => (WIDGET_KEYS as readonly SectionKey[]).includes(key);
const labelled = (list: Record<string, string>): PartLayout[] =>
  Object.entries(list).map(([key, label]) => ({ key, label }));

const section = (key: SectionKey) => ({
  key: key as SitePart,
  label: SECTION_LABELS[key],
  layouts: SECTION_LAYOUTS[key].map((l): PartLayout => ({ key: l, label: LAYOUT_LABELS[l] ?? l })),
});

export const PART_GROUPS = [
  {
    label: "Page",
    parts: [
      {
        key: "hero" as SitePart,
        label: "Introduction",
        layouts: Object.entries(HERO_LAYOUTS).map(([key, { label, hint }]): PartLayout => ({ key, label, hint })),
      },
      { key: "header" as SitePart, label: "Header", layouts: labelled(HEADER_LAYOUTS) },
      { key: "footer" as SitePart, label: "Footer", layouts: labelled(FOOTER_LAYOUTS) },
    ],
  },
  { label: "Sections", parts: SECTION_KEYS.filter((k) => !isWidget(k)).map(section) },
  { label: "Widgets", parts: SECTION_KEYS.filter(isWidget).map(section) },
];

const PARTS = new Map(PART_GROUPS.flatMap((g) => g.parts).map((p) => [p.key as string, p]));
export const partInfo = (key: string) => PARTS.get(key);

/** Reads a choice sent by the browser. Null for a part or layout that doesn't exist. */
export function parsePartChoice(input: unknown): PartChoice | null {
  const { part, layout } = (input ?? {}) as Partial<Record<keyof PartChoice, unknown>>;
  const found = typeof part === "string" ? PARTS.get(part) : undefined;
  const design = found?.layouts.find((l) => l.key === layout);
  return found && design ? { part: found.key, layout: design.key } : null;
}

/** The layout a part has now, or null for a section that isn't on the page. */
export function layoutNow(site: Site, part: SitePart): string | null {
  if (part === "header" || part === "hero" || part === "footer") return site[part].layout;
  const s = site.sections.find((x) => x.key === part);
  return s && !s.hidden ? s.layout : null;
}

/** The introduction in another layout. The one that shows a sculpture puts one on a site that has none. */
export const withHeroLayout = (site: Site, layout: HeroLayout): Site => ({
  ...site,
  art: layout === "stage" && site.art === "none" ? "stack" : site.art,
  hero: { ...site.hero, layout },
});

/**
 * Another sculpture, or none. The first one a site gets goes behind the introduction, so choosing it always
 * changes something the owner can see.
 */
export const withArt = (site: Site, art: Site["art"]): Site => ({
  ...site,
  art,
  hero: { ...site.hero, layout: site.art === "none" && art !== "none" ? "stage" : site.hero.layout },
});

/** Gives one part another layout. A hidden section also joins the page, above Contact. */
export function choosePart(site: Site, { part, layout }: PartChoice): Site {
  if (part === "header") return { ...site, header: { layout: layout as HeaderLayout } };
  if (part === "footer") return { ...site, footer: { layout: layout as FooterLayout } };
  if (part === "hero") return withHeroLayout(site, layout as HeroLayout);
  const hidden = site.sections.some((s) => s.key === part && s.hidden);
  const sections = hidden ? addSection(site.sections, part) : site.sections;
  return {
    ...site,
    sections: sections.map((s) => (s.key === part ? { ...s, layout: layout as SectionLayout } : s)),
  };
}

const picture = (name: string) => `sample/${name}.webp`;

const SAMPLE = profileDataSchema.parse({
  ...sampleProfile,
  projects: sampleProfile.projects.map((p) => ({ ...p, confidential: false })),
  gallery: [
    { id: "g1", imageKey: picture("tower"), caption: "Facade study", width: 1200, height: 900 },
    { id: "g2", imageKey: picture("stairs"), caption: "Stairwell, north side", width: 900, height: 1200 },
    { id: "g3", imageKey: picture("harbour"), caption: "Harbour at first light", width: 1200, height: 800 },
    { id: "g4", imageKey: picture("arches"), caption: "Arcade", width: 1200, height: 1200 },
    { id: "g5", imageKey: picture("dunes"), caption: "Ridge lines", width: 1200, height: 800 },
  ],
  compare: [
    {
      id: "c1",
      title: "Payments dashboard",
      note: "One screen instead of four. The number people open it for now comes first.",
      beforeKey: picture("dashboard-before"),
      afterKey: picture("dashboard-after"),
      width: 1200,
      height: 750,
    },
  ],
  video: [
    { id: "v1", url: "https://example.com/reel", title: "Showreel", length: "1:45", imageKey: picture("harbour") },
    { id: "v2", url: "https://example.com/talk", title: "Designing for bad networks", length: "18:20" },
  ],
  logos: ["Khata Labs", "Ledgerline", "Studio Kiln", "Meridian", "Tallow & Co", "Fieldnote"].map((name, i) => ({
    id: `l${i}`,
    name,
  })),
  now: [
    { id: "n1", title: "Making refunds arrive the same day", note: "First version ships in spring.", since: "October" },
    { id: "n2", title: "Writing a short guide to error messages" },
  ],
  faq: [
    { id: "f1", question: "How soon can you start?", answer: "I have a four-week notice period." },
    { id: "f2", question: "Do you work with teams abroad?", answer: "Yes. I overlap with European mornings." },
    { id: "f3", question: "How do you charge?", answer: "A fixed price per project, half up front." },
  ],
  booking: {
    url: "https://example.com/book",
    intro: "Tell me what you're working on.",
    length: "30 minutes",
    place: "Video call",
  },
});

type ContentKey = Exclude<SectionKey, "contact">;
const fill = (data: ProfileData, key: ContentKey): ProfileData => ({ ...data, [key]: SAMPLE[key] });

/** What readers of the public page could see, which is what a preview may count on. */
const inPublic = (data: ProfileData): ProfileData => ({
  ...data,
  projects: data.projects.filter((p) => !p.confidential),
});

/** The owner's profile with sample content where this design would otherwise have nothing to show. */
export function withSample(data: ProfileData, { part, layout }: PartChoice): { data: ProfileData; sample: boolean } {
  const seen = inPublic(data);
  const filled = (key: ContentKey) => ({ data: fill(data, key), sample: true });
  const own = { data, sample: false };
  if (part === "header" || part === "footer" || part === "contact") return own;
  if (part !== "hero") return hasContent(seen, part) ? own : filled(part);

  const pictured = seen.projects.some((p) => p.imageKey || (p.kind === "site" && p.shotKey));
  const lacks = !data.site.hero.image && (layout === "photo" || (layout === "cover" && !pictured));
  if (lacks) {
    const image = picture(layout === "photo" ? "portrait" : "harbour");
    return { data: { ...data, site: { ...data.site, hero: { ...data.site.hero, image } } }, sample: true };
  }
  if (layout === "career" && careerOf(seen.experience, Infinity).length === 0) return filled("experience");
  return layout === "strip" && seen.projects.length === 0 ? filled("projects") : own;
}

/**
 * The owner's page with these sections on it, each holding sample content while it has none of its own. For
 * the editor's preview, which shows a section the moment it is added or selected. `samples` names the ones
 * that needed it; anything that isn't a section is ignored.
 */
export function sectionPreview(data: ProfileData, keys: readonly unknown[]) {
  return keys.reduce<{ data: ProfileData; samples: SectionKey[] }>(
    (page, key) => {
      const section = page.data.site.sections.find((s) => s.key === key);
      if (!section) return page;
      const { data: shown, sample } = hasContent(page.data, section.key)
        ? { data: page.data, sample: false }
        : withSample(page.data, { part: section.key, layout: section.layout });
      const sections = section.hidden ? addSection(shown.site.sections, section.key) : shown.site.sections;
      return {
        data: { ...shown, site: { ...shown.site, sections } },
        samples: sample ? [...page.samples, section.key] : page.samples,
      };
    },
    { data, samples: [] },
  );
}

/** A profile showing one design of one part, whatever else the owner has hidden. */
export function partPreview(data: ProfileData, choice: PartChoice): ProfileData {
  const { data: shown } = withSample(data, choice);
  const site = choosePart(shown.site, choice);
  const wanted = (key: SectionKey) =>
    key === choice.part || (choice.part === "hero" && (key === "projects" || key === "experience"));
  return {
    ...shown,
    views: { recruiter: { hidden: [] }, client: { hidden: [] } },
    site: {
      ...site,
      sections: site.sections.map((s) => ({ ...s, enter: "none", hidden: s.hidden && !wanted(s.key) })),
    },
  };
}

/** Finished looks are shown on the owner's work. Until they have some, sample work holds its place. */
export function withSampleWork(data: ProfileData): { data: ProfileData; sample: boolean } {
  if (inPublic(data).projects.length > 0 || data.experience.length > 0) return { data, sample: false };
  return { data: fill(fill(data, "projects"), "experience"), sample: true };
}
