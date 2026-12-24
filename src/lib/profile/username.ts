const MAX = 30;
/** Letters Unicode doesn't split into a plain letter and an accent. */
const PLAIN: Record<string, string> = { ø: "o", ł: "l", ß: "ss", æ: "ae", œ: "oe", đ: "d", ð: "d", þ: "th", ı: "i" };

/**
 * A link suggested from someone's name: "Zoë O'Brien" gives "zoe-obrien". Long names are cut between words.
 * Empty when the name has too few Latin letters to make one, so the owner types their own.
 */
export function usernameFrom(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[øłßæœđðþı]/g, (c) => PLAIN[c]!)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length < 3) return "";
  if (slug.length <= MAX) return slug;
  const cut = slug.lastIndexOf("-", MAX);
  return slug.slice(0, cut >= 3 ? cut : MAX);
}
