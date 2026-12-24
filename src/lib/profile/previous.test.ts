import { describe, expect, it } from "vitest";
import { applyArrangement, makeLook } from "./looks";
import { keepPrevious, previousOn, tradePrevious, type StoredSite } from "./previous";
import { emptyProfileData, profileDataSchema } from "./schema";

const data = emptyProfileData();
const own: StoredSite = {
  look: { template: "minimal", design: { ...data.design, corners: "soft" } },
  site: {
    ...data.site,
    hero: { ...data.site.hero, image: "owner123/photo.png" },
    sections: data.site.sections.map((s) => (s.key === "contact" ? { ...s, surface: "invert", title: "Hire me" } : s)),
  },
};
const wear = (now: StoredSite, seed: string): StoredSite => {
  const made = makeLook(data, seed);
  return { look: made.look, site: applyArrangement(now.site, made.arrangement) };
};
const first = wear(own, "one");
const second = wear(first, "three");

describe("the previous design", () => {
  it("is the owner's own, however many looks they try after it", () => {
    const afterOne = keepPrevious(null, own, first);
    const afterTwo = keepPrevious(afterOne, first, second);
    const back = previousOn(afterTwo, second)!;
    expect(back.look).toEqual(own.look);
    expect(back.site).toEqual(own.site);
  });

  it("is the tried look once the owner has changed something about it", () => {
    const afterOne = keepPrevious(null, own, first);
    const changed = { ...first, look: { ...first.look, design: { ...first.look.design, corners: "soft" as const } } };
    expect(previousOn(keepPrevious(afterOne, changed, second), second)!.look).toEqual(changed.look);
  });

  it("brings back the design only: headings, pictures and order written since stay", () => {
    const stored = keepPrevious(null, own, first);
    expect(JSON.stringify(stored)).not.toMatch(/photo\.png|Hire me/);
    const later: StoredSite = {
      ...first,
      site: { ...first.site, sections: first.site.sections.map((s) => ({ ...s, title: `New ${s.key}` })).reverse() },
    };
    const back = previousOn(stored, later)!;
    expect(back.site.sections.map((s) => s.title)).toEqual(later.site.sections.map((s) => s.title));
    expect(back.site.sections.find((s) => s.key === "contact")?.surface).toBe("invert");
  });

  it("isn't offered while the site wears it, and trades places when put back", () => {
    const stored = keepPrevious(null, own, first);
    expect(previousOn(stored, own)).toBeNull();
    const traded = tradePrevious(first, own);
    expect(previousOn(traded, own)!.look).toEqual(first.look);
  });

  it("survives being stored", () => {
    const stored = keepPrevious(null, own, first);
    expect(profileDataSchema.parse({ previousDesign: stored }).previousDesign).toEqual(stored);
    expect(profileDataSchema.parse({ previousDesign: { template: "gone" } }).previousDesign).toBeNull();
  });
});
