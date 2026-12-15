import { customCssAllowed } from "@/lib/config";
import type { ProfileData } from "@/lib/profile/schema";

/**
 * Serving owner CSS. Safe in client components: it loads no parser. The sanitiser stamps every sheet with
 * its version; bump this when its rules change, and a sheet saved under another version is not served
 * until the owner saves it again.
 */
export const SANITISER_VERSION = 1;

/** The most CSS an owner can save. The editor counts against it; the sanitiser enforces it. */
export const MAX_CSS_BYTES = 16 * 1024;

/**
 * Owner CSS in its own cascade layer, scoped to the site root and stopping at the business card. The server
 * render and the editor's live preview both use this, so the two apply owner CSS the same way.
 */
export function wrapOwnerCss(css: string): string {
  return `@layer owner { @scope ([data-site-root]) to ([data-part="card"]) {\n${css}\n} }`;
}

/** The owner CSS a page should serve, or null: viewed with ?css=off, switched off, or not from this sanitiser. */
export function ownerCssFor(data: ProfileData, { cssOff }: { cssOff: boolean }): string | null {
  const c = data.customCss;
  if (cssOff || !customCssAllowed() || !c.enabled || !c.css || c.version !== SANITISER_VERSION) return null;
  return c.css;
}

type SearchParams = Record<string, string | string[] | undefined>;

/** Whether a page was asked to show without the owner's custom CSS. */
export function wantsCssOff(params: SearchParams): boolean {
  return params.css === "off";
}

/** The same page with custom CSS: its path and every query value except css=off. */
export function styledHref(path: string, params: SearchParams): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (k !== "css" && typeof v === "string") q.set(k, v);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
