import { VIEW_KEYS, type ProfileData, type SectionKey } from "./schema";

type Sections = ProfileData["site"]["sections"];

/** Swaps a shown section with the shown section before or after it, leaving hidden ones in place. */
export function moveSection(sections: Sections, key: SectionKey, d: -1 | 1): Sections {
  const shown = sections.filter((s) => !s.hidden).map((s) => s.key);
  const at = shown.indexOf(key);
  const other = shown[at + d];
  if (at < 0 || !other) return sections;
  const i = sections.findIndex((s) => s.key === key);
  const j = sections.findIndex((s) => s.key === other);
  const next = [...sections];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

/** Shows a hidden section at the end of the shown ones, but before Contact when that closes the page. */
export function addSection(sections: Sections, key: SectionKey): Sections {
  const section = sections.find((s) => s.key === key);
  if (!section) return sections;
  const rest = sections.filter((s) => s.key !== key);
  const lastShown = rest.findLastIndex((s) => !s.hidden);
  const at = rest[lastShown]?.key === "contact" ? lastShown : lastShown + 1;
  return [...rest.slice(0, at), { ...section, hidden: false }, ...rest.slice(at)];
}

/** Shows a section straight after another one, or first of all when `after` is null. */
export function placeSection(sections: Sections, key: SectionKey, after: SectionKey | null): Sections {
  const section = sections.find((s) => s.key === key);
  if (!section || after === key) return sections;
  const rest = sections.filter((s) => s.key !== key);
  const at = after === null ? 0 : rest.findIndex((s) => s.key === after) + 1;
  if (after !== null && at === 0) return addSection(sections, key);
  return [...rest.slice(0, at), { ...section, hidden: false }, ...rest.slice(at)];
}

/**
 * Takes back one change to where a section sits: the order as it was, and whether the site and each view
 * showed that section. Everything else edited since stays.
 */
export function putBack(now: ProfileData, before: ProfileData, key: SectionKey): ProfileData {
  const sections = before.site.sections.flatMap((was) => {
    const s = now.site.sections.find((x) => x.key === was.key);
    return s ? [s.key === key ? { ...s, hidden: was.hidden } : s] : [];
  });
  const views = { ...now.views };
  for (const v of VIEW_KEYS) {
    const rest = now.views[v].hidden.filter((k) => k !== key);
    views[v] = { hidden: before.views[v].hidden.includes(key) ? [...rest, key] : rest };
  }
  return { ...now, site: { ...now.site, sections }, views };
}
