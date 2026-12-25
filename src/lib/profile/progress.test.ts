import { describe, expect, it } from "vitest";
import { isSetupComplete, setupSteps } from "./progress";
import { profileDataSchema } from "./schema";

const complete = profileDataSchema.parse({
  basics: { name: "Ananya Rao", headline: "Product designer", email: "ananya@example.com" },
  highlights: [{ id: "h1", value: "40%", label: "faster checkout" }],
  experience: [{ id: "e1", company: "Razorpay", role: "Designer" }],
});

const minimal = profileDataSchema.parse({ basics: complete.basics });

describe("setupSteps", () => {
  it("asks for a name, headline and contact, then publishes; the rest comes after", () => {
    expect(setupSteps(complete, false).map((s) => [s.key, s.needed])).toEqual([
      ["basics", true],
      ["contact", true],
      ["publish", true],
      ["work", false],
      ["highlights", false],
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

  it("doesn't count a broken email as a way to reach the owner", () => {
    const broken = profileDataSchema.parse({ basics: { ...complete.basics, email: "ananya@" } });
    expect(setupSteps(broken, false).find((s) => s.key === "contact")?.done).toBe(false);
  });

  it("is complete once the page is out with a name, headline and contact", () => {
    expect(isSetupComplete(minimal, false)).toBe(false);
    expect(isSetupComplete(minimal, true)).toBe(true);
    expect(isSetupComplete(profileDataSchema.parse({}), true)).toBe(false);
  });
});
