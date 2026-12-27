/** Lists of short words the owner types, like skills and project tags: adding, renaming and moving them. */

export const TAG_LENGTH = 40;

const clean = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, TAG_LENGTH).trim();
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Adds what was typed or pasted: one word, or many split by commas, semicolons, bullets or lines. */
export function addTags(list: readonly string[], text: string, max: number): string[] {
  const next = [...list];
  for (const tag of text.split(/[,;\n\r\t•]/).map(clean))
    if (tag && next.length < max && !next.some((t) => same(t, tag))) next.push(tag);
  return next;
}

/** Another name for one of them, in the same place. An empty name changes nothing; null when another has that name. */
export function renameTag(list: readonly string[], from: string, to: string): string[] | null {
  const name = clean(to);
  if (!name) return [...list];
  if (list.some((t) => t !== from && same(t, name))) return null;
  return list.map((t) => (t === from ? name : t));
}

/** Moves one to a place in the list, counted without it. */
export function moveTag(list: readonly string[], tag: string, to: number): string[] {
  if (!list.includes(tag)) return [...list];
  const rest = list.filter((t) => t !== tag);
  const at = Math.min(Math.max(to, 0), rest.length);
  return [...rest.slice(0, at), tag, ...rest.slice(at)];
}
