import type { ProfileData } from "@/lib/profile/schema";
import { copiesOf } from "./url";

/** Uploads and screenshots: raster images only, never anything a browser could run. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const IMAGE_EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" } as const;
export type ImageType = keyof typeof IMAGE_EXT;
export type ImageExt = (typeof IMAGE_EXT)[ImageType];
export const EXT_TYPES: Record<ImageExt, ImageType> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** Reads the type from the file's first bytes; the file name and the browser's claimed type are ignored. */
function sniff(b: Uint8Array): ImageType | null {
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(b, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

export type ImageCheck = { ok: true; type: ImageType; ext: ImageExt } | { ok: false; error: string };

export function validateImage(bytes: Uint8Array): ImageCheck {
  if (bytes.byteLength > MAX_IMAGE_BYTES) return { ok: false, error: "Images can be up to 5 MB." };
  const type = sniff(bytes);
  if (!type) return { ok: false, error: "Use a PNG, JPEG or WebP image." };
  return { ok: true, type, ext: IMAGE_EXT[type] };
}

const KEY = /^[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9_-]{8,64}\.(png|jpg|webp)$/;

/** A key this app could have made. Anything else, such as a path with "..", is refused before it reaches storage. */
export function isMediaKey(key: string): boolean {
  return KEY.test(key);
}

/** The folder an owner's images live in. */
export function mediaFolder(ownerId: string): string {
  return ownerId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64) || "owner";
}

/** A new key in the owner's folder. A picture kept with smaller copies has its width in its name (copiesOf). */
export function newMediaKey(ownerId: string, ext: ImageExt, width?: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const id = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${mediaFolder(ownerId)}/${id}${width ? `_w${width}` : ""}.${ext}`;
}

export const copyKeys = (key: string): string[] => copiesOf(key).map((c) => c.name);

/** Every stored image a profile refers to. */
export function mediaKeysIn(data: ProfileData): string[] {
  const keys = [
    ...data.projects.flatMap((p) => [p.imageKey, p.shotKey, ...p.images]),
    ...data.writing.map((w) => w.imageKey),
    ...data.gallery.map((g) => g.imageKey),
    ...data.compare.flatMap((c) => [c.beforeKey, c.afterKey]),
    ...data.video.map((v) => v.imageKey),
    ...data.logos.map((l) => l.imageKey),
    data.site.hero.image,
    ...data.site.sections.map((s) => s.image),
    // Images the owner's custom CSS names stay in use while it names them.
    ...data.customCss.images,
  ];
  return [...new Set(keys.filter(isMediaKey))];
}

/**
 * This owner's images that the old profile used and the new one no longer does: removed projects,
 * removed writing, replaced images. A saved profile can name any key, so only keys in the owner's
 * own folder are ever returned for deletion.
 */
/** How long an image taken off the profile is kept before a save deletes it. */
export const MEDIA_GRACE_MS = 24 * 60 * 60 * 1000;
const MAX_RETIRED = 200;

/**
 * Works out, for a save, which of the owner's images to keep aside and which to delete now. An
 * image the new profile drops is kept aside for MEDIA_GRACE_MS; one it names again comes back; one
 * kept aside longer than that is deleted. Only the owner's own folder is ever deleted.
 */
export function retireMedia(
  before: ProfileData,
  after: ProfileData,
  ownerId: string,
  now = Date.now(),
): { retired: ProfileData["retiredMedia"]; expired: string[] } {
  const named = new Set(mediaKeysIn(after));
  const own = `${mediaFolder(ownerId)}/`;
  const since = new Map<string, string>();
  for (const r of before.retiredMedia) {
    if (r.key.startsWith(own) && !named.has(r.key)) since.set(r.key, r.at);
  }
  const stamp = new Date(now).toISOString();
  for (const key of unusedMedia(before, after, ownerId)) if (!since.has(key)) since.set(key, stamp);

  const all = [...since].map(([key, at]) => ({ key, at }));
  const fresh = (at: string) => now - Date.parse(at) < MEDIA_GRACE_MS; // an unreadable date is not fresh
  // Newest first, so the cap drops the oldest.
  const retired = all.filter((r) => fresh(r.at)).sort((a, b) => b.at.localeCompare(a.at));
  const expired = [...all.filter((r) => !fresh(r.at)), ...retired.splice(MAX_RETIRED)].map((r) => r.key);
  return { retired, expired };
}

export function unusedMedia(before: ProfileData, after: ProfileData, ownerId: string): string[] {
  const kept = new Set(mediaKeysIn(after));
  const own = `${mediaFolder(ownerId)}/`;
  return mediaKeysIn(before).filter((k) => k.startsWith(own) && !kept.has(k));
}
