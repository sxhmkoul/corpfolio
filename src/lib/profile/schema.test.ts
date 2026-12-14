import { describe, expect, it } from "vitest";
import { emptyProfileData, profileDataSchema, usernameSchema } from "./schema";

describe("usernameSchema", () => {
  it.each(["ananya", "a-rao", "rao99", "abc"])("accepts %s", (u) => {
    expect(usernameSchema.safeParse(u).success).toBe(true);
  });

  it("normalises case and spaces", () => {
    expect(usernameSchema.parse("  Ananya ")).toBe("ananya");
  });

  it.each([
    ["too short", "ab"],
    ["too long", "a".repeat(31)],
    ["leading hyphen", "-ananya"],
    ["trailing hyphen", "ananya-"],
    ["dot", "a.rao"],
    ["slash", "a/rao"],
    ["unicode", "anaña"],
  ])("rejects %s", (_, u) => {
    expect(usernameSchema.safeParse(u).success).toBe(false);
  });

  it.each(["app", "login", "auth", "demo", "not-found", "dev", "preview", "s"])("reserves the route name %s", (u) => {
    expect(usernameSchema.safeParse(u).success).toBe(false);
  });
});

describe("profileDataSchema", () => {
  it("fills defaults for an empty object", () => {
    const d = emptyProfileData();
    expect(d.basics.name).toBe("");
    expect(d.basics.showPhone).toBe(false);
    expect(d.views.recruiter.length).toBeGreaterThan(0);
  });

  it("rejects text over its limit instead of storing it", () => {
    expect(profileDataSchema.safeParse({ basics: { name: "x".repeat(81) } }).success).toBe(false);
  });

  it("caps list sizes", () => {
    const highlights = Array.from({ length: 4 }, (_, i) => ({ id: `h${i}`, value: "1", label: "x" }));
    expect(profileDataSchema.safeParse({ highlights }).success).toBe(false);
  });

  it("rejects unknown section keys in a view", () => {
    expect(profileDataSchema.safeParse({ views: { recruiter: ["hacks"] } }).success).toBe(false);
  });
});
