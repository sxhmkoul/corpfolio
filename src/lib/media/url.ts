/**
 * The public address of a stored image. Safe in client components: it only reads public env vars,
 * and picks Supabase Storage or the local /media route the same way the server picks its store.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Where stored images are served from; a key appended to it is the image's address. */
export const MEDIA_BASE = url && key ? `${url}/storage/v1/object/public/media/` : "/media/";

/** Pictures the library shows where an owner has none yet. They ship with the app. */
const SAMPLE = /^sample\/[a-z0-9-]+\.webp$/;

export function mediaUrl(mediaKey: string): string {
  if (!mediaKey) return "";
  if (SAMPLE.test(mediaKey)) return `/samples/${mediaKey.slice(7)}`;
  return `${MEDIA_BASE}${mediaKey}`;
}

/** The widths smaller copies of a picture are kept at. Stored pictures rely on these: add widths, never change one. */
export const COPY_WIDTHS = [640, 1280] as const;

/** A picture stored with its width in its name, which says which copies sit beside it. */
const SIZED = /^(.*\/[A-Za-z0-9_-]{16}_w(\d{1,5}))\.(?:png|jpg|webp)$/;

/** The copies of a picture, by address or by key: each a good deal narrower than the picture itself. */
export function copiesOf(name: string): { name: string; width: number }[] {
  const m = SIZED.exec(name);
  if (!m) return [];
  return COPY_WIDTHS.filter((w) => w < Number(m[2]) * 0.8).map((width) => ({ name: `${m[1]}-s${width}.webp`, width }));
}

/** The `srcset` for a stored picture's address, or undefined when it has no smaller copies. */
export function srcSetOf(src: string): string | undefined {
  const copies = copiesOf(src);
  if (copies.length === 0) return undefined;
  return [...copies, { name: src, width: Number(SIZED.exec(src)![2]) }].map((c) => `${c.name} ${c.width}w`).join(", ");
}
