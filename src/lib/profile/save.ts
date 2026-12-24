import "server-only";
import { sanitiseCss } from "@/lib/custom-css/sanitise";
import { retireMedia } from "@/lib/media/validate";
import { isEmail } from "./format";
import { customCssSchema, type ProfileData } from "./schema";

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
    previousDesign: stored.previousDesign,
    // The editor holds a half-typed address back; this is for a tab that doesn't.
    basics:
      isEmail(incoming.basics.email) || !incoming.basics.email
        ? incoming.basics
        : { ...incoming.basics, email: stored.basics.email },
  };
  const { retired, expired } = retireMedia(stored, merged, ownerId);
  return { data: { ...merged, retiredMedia: retired }, expired };
}

/**
 * The owner's CSS run through the sanitiser and stored beside its source. A sheet the sanitiser refuses (over
 * the limit, or one it couldn't check) changes nothing: the last saved sheet stays live. So does one the stored
 * record couldn't hold: a record that doesn't read back would take the owner's editor and site down with it.
 */
export function cssSave(
  stored: ProfileData,
  source: string,
  ownerId: string,
): { ok: true; data: ProfileData; expired: string[] } | { ok: false; reason: string } {
  const r = sanitiseCss(source, ownerId);
  if (!r.ok) return { ok: false, reason: r.reason };
  const customCss = customCssSchema.safeParse({ ...r, source, enabled: stored.customCss.enabled });
  if (!customCss.success) return { ok: false, reason: "Too long to store" };
  const after: ProfileData = { ...stored, customCss: customCss.data };
  const { retired, expired } = retireMedia(stored, after, ownerId);
  return { ok: true, data: { ...after, retiredMedia: retired }, expired };
}

/** Turns the owner's CSS on or off and leaves the sheet alone, so it works even when their text can't be saved. */
export function cssSwitch(stored: ProfileData, enabled: boolean): ProfileData {
  return { ...stored, customCss: { ...stored.customCss, enabled } };
}
