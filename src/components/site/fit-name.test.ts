import { describe, expect, it } from "vitest";
import { wordUnits } from "./fit-name";

describe("wordUnits", () => {
  it("measures the longest word by its letters, not their number", () => {
    expect(wordUnits("Li Mohammed")).toBe(wordUnits("Mohammed"));
    expect(wordUnits("mmmmmm")).toBeGreaterThan(wordUnits("llllllllll"));
  });
  it("never lets a very short name grow without limit", () => {
    expect(wordUnits("Li")).toBe(3);
    expect(wordUnits("")).toBe(3);
  });
});
