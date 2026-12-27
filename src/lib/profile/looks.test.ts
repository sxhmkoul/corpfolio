import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/card-look";
import {
  applyArrangement,
  arrangementOf,
  canFill,
  choiceInUse,
  chosenLook,
  firstChoice,
  firstSite,
  LOOK_VERSIONS,
  makeLook,
  PALETTES,
  parseChoice,
  RECIPES,
} from "./looks";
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

describe("firstSite", () => {
  const empty = profileDataSchema.parse({ basics: { name: "Meera Iyer" } });
  const shown = (d: ProfileData) => d.site.sections.filter((s) => !s.hidden).map((s) => s.key);

  it("opens on a sculpture whatever the owner has, and is a site that can be stored", () => {
    for (const owner of seeds.slice(0, 60)) {
      const { data } = firstSite(empty, owner);
      expect(data.site.hero.layout).toBe("stage");
      expect(data.site.art).not.toBe("none");
      expect(profileDataSchema.parse(data)).toEqual(data);
    }
  });

  it("rarely gives two owners the same first site", () => {
    const made = seeds.map((owner) => JSON.stringify(firstSite(empty, owner)));
    expect(new Set(made).size).toBeGreaterThan(seeds.length * 0.9);
  });

  it("shows whatever a résumé filled in, with contact last", () => {
    const order = ["highlights", "projects", "experience", "services", "testimonials", "skills"];
    expect(shown(firstSite(empty, "a").data)).toEqual([...order, "contact"]);
    const imported = profileDataSchema.parse({ ...empty, education: [{ id: "e", school: "NID", degree: "M.Des" }] });
    expect(shown(firstSite(imported, "a").data)).toEqual([...order, "education", "contact"]);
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

describe("the library's looks", () => {
  const recipes = Object.keys(RECIPES);
  const versions = Array.from({ length: LOOK_VERSIONS }, (_, version) => version);
  const bare = (x: ReturnType<typeof chosenLook>) => JSON.stringify([x.look, x.arrangement]);

  it.each(recipes)("%s: each version differs from the next, and can be stored", (recipe) => {
    const first = firstChoice("ananya", recipe);
    const made = versions.map((version) => chosenLook(pictured(3), "ananya", { ...first, version }));
    made.forEach((m, i) => {
      if (i > 0) expect(bare(m)).not.toBe(bare(made[i - 1]!));
      expect(parseSiteLook(m.look)).toEqual(m.look);
      const site = applyArrangement(sampleProfile.site, m.arrangement);
      expect(profileDataSchema.parse({ site }).site).toEqual(site);
    });
  });

  it("changes only the colours when another palette is picked", () => {
    for (const recipe of recipes) {
      const [a, b] = RECIPES[recipe]!.palettes.map((palette) =>
        chosenLook(pictured(3), "ananya", { recipe, version: 2, palette }),
      );
      expect(b!.arrangement).toEqual(a!.arrangement);
      expect({ ...b!.look.design, colors: a!.look.design.colors }).toEqual(a!.look.design);
      expect(b!.look.design.colors).not.toEqual(a!.look.design.colors);
    }
  });

  it("opens each recipe differently for different owners", () => {
    for (const recipe of recipes) {
      const opened = seeds.slice(0, 60).map((o) => bare(chosenLook(pictured(3), o, firstChoice(o, recipe))));
      expect(new Set(opened).size, recipe).toBeGreaterThan(10);
    }
  });

  it("knows which look a site is wearing until the owner changes something", () => {
    const data = pictured(3);
    for (const recipe of recipes) {
      const choice = { ...firstChoice("ananya", recipe), version: 1 };
      const { look, arrangement } = chosenLook(data, "ananya", choice);
      const wearing = { ...data, design: look.design, site: applyArrangement(data.site, arrangement) };
      const found = choiceInUse(wearing, "ananya", look)!;
      expect(bare(chosenLook(data, "ananya", found))).toBe(bare(chosenLook(data, "ananya", choice)));
      wearing.site.sections[0]!.width = wearing.site.sections[0]!.width === "narrow" ? "wide" : "narrow";
      expect(choiceInUse(wearing, "ananya", look)).toBeNull();
    }
  });

  it("holds back looks the owner's content can't fill", () => {
    expect(canFill(pictured(0), "gallery")).toBe(false);
    expect(canFill(pictured(1), "gallery")).toBe(true);
    expect(canFill(pictured(3), "portrait")).toBe(false);
    for (const [key, r] of Object.entries(RECIPES)) expect(Boolean(r.fits), key).toBe(Boolean(r.needs));
  });

  it("refuses a choice that isn't in the library", () => {
    const good = firstChoice("ananya", "poster");
    expect(parseChoice({ ...good, extra: 1 })).toEqual(good);
    for (const bad of [
      null,
      { ...good, recipe: "constructor" },
      { ...good, version: LOOK_VERSIONS },
      { ...good, version: 0.5 },
      { ...good, version: "1" },
      { ...good, palette: "nope" },
    ])
      expect(parseChoice(bad)).toBeNull();
  });
});
