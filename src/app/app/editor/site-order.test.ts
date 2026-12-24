import { describe, expect, it } from "vitest";
import { profileDataSchema } from "@/lib/profile/schema";
import { addSection, moveSection } from "./site-order";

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
