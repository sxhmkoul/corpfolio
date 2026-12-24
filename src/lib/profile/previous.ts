import { applyArrangement, arrangementOf, designText } from "./looks";
import type { ProfileData } from "./schema";
import type { SiteLook } from "./site-look";

/** Everything about how a site looks and is arranged. */
export type StoredSite = { look: SiteLook; site: ProfileData["site"] };
type Previous = ProfileData["previousDesign"];

const textOf = ({ look, site }: StoredSite) => designText({ look, arrangement: arrangementOf(site) });

/** The design alone: no headings or pictures, which stay with the content and are never put back. */
const bare = (site: ProfileData["site"]): ProfileData["site"] => ({
  ...site,
  hero: { ...site.hero, image: "" },
  sections: site.sections.map((s) => ({ ...s, title: "", image: "" })),
});

const kept = (now: StoredSite, next: StoredSite): Previous => ({
  ...now.look,
  site: bare(now.site),
  replacedBy: textOf(next),
});

/**
 * What to keep when a whole design replaces another. Someone trying look after look keeps the design they
 * started from: one the owner has not touched since it was put on is not worth keeping over it.
 */
export function keepPrevious(stored: Previous, now: StoredSite, next: StoredSite): Previous {
  const [from, to] = [textOf(now), textOf(next)];
  if (from === to) return stored;
  return stored && stored.replacedBy === from ? { ...stored, replacedBy: to } : kept(now, next);
}

/** The kept design on the site as it is now, or null when there is none or the site already wears it. */
export function previousOn(stored: Previous, now: StoredSite): StoredSite | null {
  if (!stored) return null;
  const { template, design, site } = stored;
  const back = { look: { template, design }, site: applyArrangement(now.site, arrangementOf(site)) };
  return textOf(back) === textOf(now) ? null : back;
}

/** Going back trades places: the design being left is kept, so the owner can change their mind again. */
export const tradePrevious = kept;
