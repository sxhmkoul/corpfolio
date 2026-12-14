import { describe, expect, it } from "vitest";
import { isSetupComplete, setupSteps } from "./progress";
import { profileDataSchema } from "./schema";

const complete = profileDataSchema.parse({
  basics: { name: "Ananya Rao", headline: "Product designer", email: "ananya@example.com" },
  highlights: [{ id: "h1", value: "40%", label: "faster checkout" }],
  experience: [{ id: "e1", company: "Razorpay", role: "Designer" }],
});

describe("setupSteps", () => {
  it("has five steps in order, ending with publish", () => {
    expect(setupSteps(complete, false).map((s) => s.key)).toEqual([
      "basics",
      "highlights",
      "work",
      "contact",
      "publish",
    ]);
  });

  it("marks nothing done on an empty profile", () => {
    expect(setupSteps(profileDataSchema.parse({}), false).every((s) => !s.done)).toBe(true);
  });

  it("counts a project as work", () => {
    const projectOnly = profileDataSchema.parse({
      ...complete,
      experience: [],
      projects: [{ id: "p1", title: "Checkout" }],
    });
    expect(setupSteps(projectOnly, false).find((s) => s.key === "work")?.done).toBe(true);
  });

  it("is complete only once content is there and the page is published", () => {
    expect(isSetupComplete(complete, false)).toBe(false);
    expect(isSetupComplete(complete, true)).toBe(true);
    expect(isSetupComplete(profileDataSchema.parse({}), true)).toBe(false);
  });
});
