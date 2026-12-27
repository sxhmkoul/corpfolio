import { describe, expect, it } from "vitest";
import { addTags, moveTag, renameTag } from "./tags";

const list = ["Figma", "Research", "Prototyping"];

describe("addTags", () => {
  it("adds one, or a pasted list, leaving out what is already there", () => {
    expect(addTags(list, "  Design   systems ", 40)).toEqual([...list, "Design systems"]);
    expect(addTags([], "SQL, Python; dbt\nAirflow\r\n• Looker,, sql", 40)).toEqual([
      "SQL",
      "Python",
      "dbt",
      "Airflow",
      "Looker",
    ]);
    expect(addTags(list, "FIGMA", 40)).toEqual(list);
  });

  it("keeps to the limits", () => {
    expect(addTags(list, "a, b, c", 4)).toEqual([...list, "a"]);
    expect(addTags([], "x".repeat(60), 40)[0]).toHaveLength(40);
  });
});

describe("renameTag", () => {
  it("renames in place, and may change only the capitals", () => {
    expect(renameTag(list, "Research", "User research")).toEqual(["Figma", "User research", "Prototyping"]);
    expect(renameTag(list, "Figma", "FIGMA")).toEqual(["FIGMA", "Research", "Prototyping"]);
  });

  it("keeps the old name when the new one is empty, and refuses one that is taken", () => {
    expect(renameTag(list, "Figma", "   ")).toEqual(list);
    expect(renameTag(list, "Figma", "research")).toBeNull();
  });
});

describe("moveTag", () => {
  it("moves one to any place, never off the ends", () => {
    expect(moveTag(list, "Prototyping", 0)).toEqual(["Prototyping", "Figma", "Research"]);
    expect(moveTag(list, "Figma", 1)).toEqual(["Research", "Figma", "Prototyping"]);
    expect(moveTag(list, "Figma", 99)).toEqual(["Research", "Prototyping", "Figma"]);
    expect(moveTag(list, "Nothing", 0)).toEqual(list);
  });
});
