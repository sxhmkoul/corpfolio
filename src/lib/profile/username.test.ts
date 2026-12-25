import { describe, expect, it } from "vitest";
import { usernameSchema } from "./schema";
import { usernameFrom } from "./username";

describe("usernameFrom", () => {
  it.each([
    ["Ananya Rao", "ananya-rao"],
    ["  Zoë O'Brien ", "zoe-obrien"],
    ["Søren Łukasz", "soren-lukasz"],
    ["Bartholomew Featherstonehaugh-Cholmondeley", "bartholomew-featherstonehaugh"],
    ["Bartholomew Fitzgerald Montgomery", "bartholomew-fitzgerald"],
    ["Wolfeschlegelsteinhausenbergerdorff", "wolfeschlegelsteinhausenberger"],
  ])("%s", (name, link) => {
    expect(usernameFrom(name)).toBe(link);
    expect(usernameSchema.safeParse(link).success).toBe(true);
  });

  it.each(["", "Al", "王小明", "अनन्या राव", "!!!"])("suggests nothing for %s", (name) => {
    expect(usernameFrom(name)).toBe("");
  });
});
