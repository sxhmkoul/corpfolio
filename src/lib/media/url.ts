/**
 * The public address of a stored image. Safe in client components: it only reads public env vars,
 * and picks Supabase Storage or the local /media route the same way the server picks its store.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Where stored images are served from; a key appended to it is the image's address. */
export const MEDIA_BASE = url && key ? `${url}/storage/v1/object/public/media/` : "/media/";

export function mediaUrl(mediaKey: string): string {
  if (!mediaKey) return "";
  return `${MEDIA_BASE}${mediaKey}`;
}
