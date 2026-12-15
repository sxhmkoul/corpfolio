import "server-only";
import { sanitiseCss } from "@/lib/custom-css/sanitise";
import { retireMedia } from "@/lib/media/validate";
import type { ProfileData } from "./schema";

/**
 * How the editor's saves combine with what is stored. The card, the site design and the custom CSS each have
 * their own save, so a content save keeps the stored ones: an editor tab opened earlier can't put back an old
 * look. Images are retired against the merged record, so an image only the stored CSS uses is never retired
 * by a content save.
 */
export function contentSave(stored: ProfileData, incoming: ProfileData, ownerId: string) {
  const merged: ProfileData = {
    ...incoming,
    card: stored.card,
    design: stored.design,
    customCss: stored.customCss,
  };
  const { retired, expired } = retireMedia(stored, merged, ownerId);
  return { data: { ...merged, retiredMedia: retired }, expired };
}

/**
 * The owner's CSS run through the sanitiser and stored beside its source. A sheet the sanitiser refuses (over
 * the limit, or one it couldn't check) changes nothing: the last saved sheet stays live.
 */
export function cssSave(
  stored: ProfileData,
  input: { source: string; enabled: boolean },
  ownerId: string,
): { ok: true; data: ProfileData; expired: string[] } | { ok: false; reason: string } {
  const r = sanitiseCss(input.source, ownerId);
  if (!r.ok) return { ok: false, reason: r.reason };
  const after: ProfileData = {
    ...stored,
    customCss: {
      source: input.source,
      css: r.css,
      images: r.images,
      diagnostics: r.diagnostics,
      version: r.version,
      enabled: input.enabled,
    },
  };
  const { retired, expired } = retireMedia(stored, after, ownerId);
  return { ok: true, data: { ...after, retiredMedia: retired }, expired };
}
