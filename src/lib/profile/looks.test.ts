import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/card-look";
import { applyArrangement, arrangementOf, makeLook, PALETTES, RECIPES } from "./looks";
import { sampleProfile } from "./sample";
import { profileDataSchema, SECTION_LAYOUTS, type ProfileData } from "./schema";
import { parseSiteLook } from "./site-look";

const seeds = Array.from({ length: 400 }, (_, i) => `owner-${i}`);
const pictured = (n: number): ProfileData =>
  profileDataSchema.parse({
    ...sampleProfile,
    projects: sampleProfile.projects.map((p, i) => ({
      ...p,
      confidential: false,
      imageKey: i < n ? `u/picture0${i}.png` : "",
    })),
  });

describe("palettes", () => {
  it.each(Object.entries(PALETTES))("%s keeps text at 7:1 and its accent at 3:1", (_, c) => {
    expect(contrast(c.bg, c.ink)).toBeGreaterThanOrEqual(7);
    expect(contrast(c.bg, c.accent)).toBeGreaterThanOrEqual(3);
  });
});

describe("makeLook", () => {
  it("gives the same owner the same look every time", () => {
    expect(makeLook(sampleProfile, "ananya")).toEqual(makeLook(sampleProfile, "ananya"));
  });

  it("only makes looks the site can store and draw as they are", () => {
    for (const seed of seeds) {
      const { look, arrangement } = makeLook(pictured(3), seed);
      expect(parseSiteLook(look)).toEqual(look);
      const site = applyArrangement(sampleProfile.site, arrangement);
      expect(profileDataSchema.parse({ site }).site).toEqual(site);
      for (const s of site.sections) expect(SECTION_LAYOUTS[s.key]).toContain(s.layout);
    }
  });

  it("reaches every recipe, and rarely gives two owners the same site", () => {
    const data = profileDataSchema.parse({
      ...pictured(3),
      site: { ...sampleProfile.site, hero: { image: "u/portrait0.png" } },
    });
    const made = seeds.map((s) => makeLook(data, s));
    expect(new Set(made.map((m) => m.recipe))).toEqual(new Set(Object.keys(RECIPES)));
    // Only what a new site shows counts: a difference in a section nobody sees is no difference.
    const seen = made.map(({ look, arrangement: { sections, ...rest } }) =>
      JSON.stringify([look, rest, sections.projects, sections.experience, sections.contact]),
    );
    expect(new Set(seen).size).toBeGreaterThan(seeds.length * 0.9);
  });

  it("never picks a design whose pictures the owner doesn't have", () => {
    for (const seed of seeds) {
      const none = makeLook(pictured(0), seed);
      expect(["cover", "strip", "photo"]).not.toContain(none.arrangement.hero.layout);
      expect(["strip", "photo"]).not.toContain(makeLook(pictured(1), seed).arrangement.hero.layout);
    }
  });

  it("never hides pictures the owner does have behind a text-only list", () => {
    for (const seed of seeds) {
      const { arrangement } = makeLook(pictured(1), seed);
      expect(arrangement.sections.projects.layout).not.toBe("index");
    }
  });

  it("does not count pictures only private links show", () => {
    const hidden = pictured(3);
    hidden.projects.forEach((p) => (p.confidential = true));
    for (const seed of seeds) expect(makeLook(hidden, seed).arrangement.hero.layout).not.toBe("cover");
  });

  it("changes recipe when asked for another", () => {
    for (const seed of seeds) expect(makeLook(sampleProfile, seed, "poster").recipe).not.toBe("poster");
  });
});

describe("applyArrangement", () => {
  const site = profileDataSchema.parse({
    site: {
      hero: { image: "u/portrait0.png" },
      sections: [
        { key: "skills", title: "What I use", surface: "image", image: "u/backdrop0.png" },
        { key: "projects", hidden: true },
      ],
    },
  }).site;

  it("keeps the owner's order, hidden sections, headings and pictures", () => {
    const next = applyArrangement(site, makeLook(sampleProfile, "x").arrangement);
    expect(next.sections.map((s) => s.key)).toEqual(site.sections.map((s) => s.key));
    expect(next.sections[0]).toMatchObject({ key: "skills", title: "What I use", image: "u/backdrop0.png" });
    expect(next.sections[1]).toMatchObject({ key: "projects", hidden: true });
    expect(next.hero.image).toBe("u/portrait0.png");
  });

  it("undoes a look exactly, and keeps a heading typed since", () => {
    const before = arrangementOf(site);
    const tried = applyArrangement(site, makeLook(sampleProfile, "x").arrangement);
    expect(applyArrangement(tried, before)).toEqual(site);
    tried.sections[0]!.title = "Typed since";
    expect(applyArrangement(tried, before).sections[0]!.title).toBe("Typed since");
  });
});
