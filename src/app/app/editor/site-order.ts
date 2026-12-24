import type { ProfileData, SectionKey } from "@/lib/profile/schema";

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
