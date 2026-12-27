import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mediaUrl } from "@/lib/media/url";
import {
  choosePart,
  withArt,
  withHeroLayout,
  layoutNow,
  parsePartChoice,
  PART_GROUPS,
  partPreview,
  sectionPreview,
  withSample,
  withSampleWork,
} from "./library";
import { ARTWORKS, keysOf } from "./site-options";
import { profileDataSchema, SECTION_KEYS, SECTION_LAYOUTS } from "./schema";
import { hasContent, visibleProfile } from "./views";

const blank = profileDataSchema.parse({ basics: { name: "Ana" } });
const choices = PART_GROUPS.flatMap((g) => g.parts).flatMap((p) =>
  p.layouts.map((l) => ({ part: p.key, layout: l.key })),
);

describe("the editor's preview of sections being added", () => {
  const on = (data: typeof blank) => visibleProfile(data, "recruiter").sections;

  it("shows an empty widget with sample content before it is on the page", () => {
    const { data, samples } = sectionPreview(blank, ["faq"]);
    expect(samples).toEqual(["faq"]);
    expect(on(data)).toContain("faq");
    expect(on(data).at(-1)).toBe("contact");
    expect(on(blank)).not.toContain("faq");
  });

  it("uses the owner's own content as soon as there is some, and fills in nothing else", () => {
    const own = profileDataSchema.parse({ ...blank, faq: [{ id: "f1", question: "When?", answer: "Now." }] });
    const { data, samples } = sectionPreview(own, ["faq"]);
    expect(samples).toEqual([]);
    expect(data.faq).toEqual(own.faq);
    expect(data.gallery).toEqual([]);
  });

  it("shows several at once, so adding a second doesn't take the first away", () => {
    const { data, samples } = sectionPreview(blank, ["gallery", "faq"]);
    expect(samples).toEqual(["gallery", "faq"]);
    expect(on(data)).toEqual(expect.arrayContaining(["gallery", "faq"]));
  });

  it("ignores a section that doesn't exist", () =>
    expect(sectionPreview(blank, ["nope", undefined])).toEqual({ data: blank, samples: [] }));
});

describe("the library's section designs", () => {
  it("offers every layout of every section once", () => {
    for (const key of SECTION_KEYS)
      expect(choices.filter((c) => c.part === key).map((c) => c.layout)).toEqual([...SECTION_LAYOUTS[key]]);
  });

  it("gives every design something to show, even for an empty profile", () => {
    for (const choice of choices) {
      const data = partPreview(blank, choice);
      expect(layoutNow(data.site, choice.part)).toBe(choice.layout);
      if (choice.part === "hero" || choice.part === "header" || choice.part === "footer") continue;
      expect(hasContent(data, choice.part), choice.part).toBe(true);
      expect(visibleProfile(data, "recruiter").sections).toContain(choice.part);
    }
  });

  it("ships every sample picture it shows", () => {
    const keys = new Set(
      choices.flatMap((c) => JSON.stringify(partPreview(blank, c)).match(/sample\/[\w-]+\.\w+/g) ?? []),
    );
    expect(keys.size).toBe(8);
    for (const key of keys) {
      expect(mediaUrl(key)).toMatch(/^\/samples\//);
      expect(existsSync(join(process.cwd(), "public", mediaUrl(key))), key).toBe(true);
    }
  });

  it("shows the owner's own content, never the sample, once there is some", () => {
    const own = profileDataSchema.parse({ faq: [{ id: "q", question: "Mine?", answer: "Yes" }] });
    expect(withSample(own, { part: "faq", layout: "open" })).toEqual({ data: own, sample: false });
    expect(withSample(blank, { part: "faq", layout: "open" }).sample).toBe(true);
  });

  it("treats confidential projects as nothing to show, since readers can't see them", () => {
    const secret = profileDataSchema.parse({ projects: [{ id: "p", title: "Secret", confidential: true }] });
    const { data, sample } = withSample(secret, { part: "projects", layout: "grid" });
    expect(sample).toBe(true);
    expect(JSON.stringify(data)).not.toContain("Secret");
    expect(withSampleWork(secret).sample).toBe(true);
  });

  it("changes one part, and adds a hidden section above Contact", () => {
    const site = choosePart(blank.site, { part: "faq", layout: "open" });
    const shown = site.sections.filter((s) => !s.hidden).map((s) => s.key);
    expect(shown.slice(-2)).toEqual(["faq", "contact"]);
    expect(site.hero).toEqual(blank.site.hero);
    const footer = choosePart(site, { part: "footer", layout: "signoff" });
    expect(footer).toEqual({ ...site, footer: { layout: "signoff" } });
  });

  it("refuses a part or layout that doesn't exist", () => {
    for (const bad of [null, {}, { part: "faq", layout: "poster" }, { part: "constructor", layout: "x" }, { part: 1 }])
      expect(parsePartChoice(bad)).toBeNull();
    expect(parsePartChoice({ part: "faq", layout: "open", extra: 1 })).toEqual({ part: "faq", layout: "open" });
  });
});

describe("sculptures", () => {
  const { site } = profileDataSchema.parse({});

  it("come with every picture the page asks for", () => {
    for (const art of keysOf(ARTWORKS)) {
      const files = ["dark", "pale"].flatMap((tone) =>
        ["key", "fill"].flatMap((lamp) => [800, 1600].map((w) => `${art}-${tone}-${lamp}-${w}.webp`)),
      );
      for (const file of [...files, `${art}-thumb.webp`]) expect(existsSync(join("public/art", file)), file).toBe(true);
    }
  });

  it("show as soon as one is chosen, and never leave the introduction that needs one empty", () => {
    const first = withArt(site, "fins");
    expect(first).toMatchObject({ art: "fins", hero: { layout: "stage" } });
    // Later choices leave the introduction the owner has picked since.
    expect(withArt(withHeroLayout(first, "poster"), "cut")).toMatchObject({ art: "cut", hero: { layout: "poster" } });
    expect(withHeroLayout(site, "stage").art).toBe("stack");
    expect(withHeroLayout(first, "stage").art).toBe("fins");
    expect(withHeroLayout(site, "poster").art).toBe("none");
  });
});
