import { isEmail, webUrl } from "./format";
import type { ProfileData, SectionKey, ViewKey } from "./schema";

/**
 * What a reader sees: the profile filtered by view, with confidential details
 * removed unless the private link allows them, and the phone number hidden
 * unless the owner chose to show it.
 */
export type VisibleProfile = {
  data: ProfileData;
  sections: SectionKey[];
  view: ViewKey;
  showConfidential: boolean;
};

export function visibleProfile(
  data: ProfileData,
  view: ViewKey,
  opts: { showConfidential?: boolean } = {},
): VisibleProfile {
  const showConfidential = opts.showConfidential ?? false;

  const experience = data.experience.map((e) =>
    e.confidential && !showConfidential ? { ...e, company: e.companyDescription || "Confidential company" } : e,
  );

  const projects = showConfidential ? data.projects : data.projects.filter((p) => !p.confidential);

  const { showPhone, phone, email } = data.basics;
  const basics = { ...data.basics, phone: showPhone ? phone : "", email: isEmail(email) ? email : "" };

  const filtered: ProfileData = { ...data, basics, experience, projects };

  const viewHides = new Set(data.views[view].hidden);
  const sections = data.site.sections
    .filter((s) => !s.hidden && !viewHides.has(s.key) && hasContent(filtered, s.key))
    .map((s) => s.key);

  return { data: filtered, sections, view, showConfidential };
}

export function hasContent(data: ProfileData, key: SectionKey): boolean {
  switch (key) {
    case "skills":
      return data.skills.length > 0;
    case "contact":
      return Boolean(data.basics.name || data.basics.email);
    case "gallery":
      return data.gallery.some((g) => g.imageKey);
    case "compare":
      return data.compare.some((c) => c.beforeKey && c.afterKey);
    case "video":
      return data.video.some((v) => webUrl(v.url));
    case "logos":
      return data.logos.some((l) => l.name || l.imageKey);
    case "now":
      return data.now.some((n) => n.title);
    case "faq":
      return data.faq.some((f) => f.question && f.answer);
    case "booking":
      return webUrl(data.booking.url) !== null;
    default:
      return data[key].length > 0;
  }
}

/**
 * Whether readers of the public page see a section, and if not, why: it has nothing in it, it isn't on the
 * site, the public page's view leaves it out, or everything in it is confidential.
 */
export type OnSite = "shown" | "empty" | "off" | "view" | "confidential";
export function onSite(data: ProfileData, key: SectionKey, publicView: ViewKey): OnSite {
  if (!hasContent(data, key)) return "empty";
  if (data.site.sections.some((s) => s.key === key && s.hidden)) return "off";
  if (data.views[publicView].hidden.includes(key)) return "view";
  return hasContent(visibleProfile(data, publicView).data, key) ? "shown" : "confidential";
}

/**
 * The sections a view of the page doesn't show, which can be put on it. One whose content is all confidential
 * is left out: adding it would show nothing.
 */
export function addableTo(data: ProfileData, view: ViewKey): SectionKey[] {
  const page = visibleProfile(data, view);
  return data.site.sections
    .map((s) => s.key)
    .filter((k) => !page.sections.includes(k) && hasContent(page.data, k) === hasContent(data, k));
}

/** Shows a section in one view of the site. */
export const showInView = (views: ProfileData["views"], view: keyof ProfileData["views"], key: SectionKey) => ({
  ...views,
  [view]: { hidden: views[view].hidden.filter((k) => k !== key) },
});

export function displayCompany(e: ProfileData["experience"][number], showConfidential: boolean) {
  if (!e.confidential || showConfidential) return e.company;
  return e.companyDescription || "Confidential company";
}

export function dateRange(start: string, end: string) {
  if (!start && !end) return "";
  if (!end) return `${start} – present`;
  if (!start) return end;
  return `${start} – ${end}`;
}
