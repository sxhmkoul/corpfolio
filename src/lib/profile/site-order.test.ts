import { describe, expect, it } from "vitest";
import { profileDataSchema } from "./schema";
import { addSection, moveSection, placeSection, putBack } from "./site-order";

const sections = profileDataSchema.parse({
  site: {
    sections: [
      { key: "projects", hidden: false },
      { key: "skills", hidden: true },
      { key: "experience", hidden: false },
      { key: "services", hidden: true },
      { key: "contact", hidden: false },
    ],
  },
}).site.sections;
const shown = (s: typeof sections) => s.filter((x) => !x.hidden).map((x) => x.key);

describe("moveSection", () => {
  it("swaps with the neighbouring shown section, skipping hidden ones", () => {
    expect(shown(moveSection(sections, "experience", -1)).slice(0, 3)).toEqual(["experience", "projects", "contact"]);
    expect(shown(moveSection(sections, "experience", 1)).slice(0, 3)).toEqual(["projects", "contact", "experience"]);
  });
  it("leaves the order alone at either end", () => {
    expect(moveSection(sections, "projects", -1)).toBe(sections);
    expect(moveSection(sections, "contact", 1)).toBe(sections);
  });
});

describe("addSection", () => {
  it("shows a hidden section last, keeping Contact as the close of the page (F3)", () => {
    expect(shown(addSection(sections, "services")).slice(0, 4)).toEqual([
      "projects",
      "experience",
      "services",
      "contact",
    ]);
  });
  it("adds after the last section when the owner has put something below Contact", () => {
    const moved = moveSection(sections, "contact", -1);
    expect(shown(addSection(moved, "services"))).toEqual(["projects", "contact", "experience", "services"]);
  });
});

describe("placeSection", () => {
  it("shows a hidden section exactly where it was asked for, even below Contact", () => {
    expect(shown(placeSection(sections, "services", "projects")).slice(0, 4)).toEqual([
      "projects",
      "services",
      "experience",
      "contact",
    ]);
    expect(shown(placeSection(sections, "services", null))[0]).toBe("services");
    expect(shown(placeSection(sections, "services", "contact")).slice(2, 4)).toEqual(["contact", "services"]);
  });
  it("moves one that is already shown, up or down", () => {
    expect(shown(placeSection(sections, "contact", null)).slice(0, 3)).toEqual(["contact", "projects", "experience"]);
    expect(shown(placeSection(sections, "projects", "experience")).slice(0, 3)).toEqual([
      "experience",
      "projects",
      "contact",
    ]);
  });
  it("leaves a section dropped on itself alone, and keeps every section", () => {
    expect(placeSection(sections, "projects", "projects")).toBe(sections);
    const keys = (s: typeof sections) => s.map((x) => x.key).sort();
    expect(keys(placeSection(sections, "faq", "experience"))).toEqual(keys(sections));
  });
});

describe("putBack", () => {
  const before = profileDataSchema.parse({ site: { sections } });
  it("undoes an addition but keeps what was changed since", () => {
    const added = {
      ...before,
      headline: "Typed since",
      site: { ...before.site, sections: placeSection(before.site.sections, "services", "projects") },
      views: { ...before.views, recruiter: { hidden: [] } },
    };
    added.site.sections = added.site.sections.map((s) => (s.key === "projects" ? { ...s, title: "Selected work" } : s));
    const back = putBack(added, before, "services");
    expect(shown(back.site.sections)).toEqual(shown(before.site.sections));
    expect(back.site.sections.find((s) => s.key === "projects")?.title).toBe("Selected work");
    expect(back.views.recruiter.hidden).toEqual(before.views.recruiter.hidden.filter((k) => k === "services"));
    expect(back).toHaveProperty("headline", "Typed since");
  });
  it("undoes a move", () => {
    const moved = {
      ...before,
      site: { ...before.site, sections: placeSection(before.site.sections, "contact", null) },
    };
    expect(putBack(moved, before, "contact").site.sections).toEqual(before.site.sections);
  });
});
