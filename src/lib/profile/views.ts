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

  const basics = data.basics.showPhone ? data.basics : { ...data.basics, phone: "" };

  const filtered: ProfileData = { ...data, basics, experience, projects };

  const sections = data.views[view].filter((key) => hasContent(filtered, key));

  return { data: filtered, sections, view, showConfidential };
}

export function hasContent(data: ProfileData, key: SectionKey): boolean {
  switch (key) {
    case "skills":
      return data.skills.length > 0;
    default:
      return data[key].length > 0;
  }
}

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
