import { describe, expect, it } from "vitest";
import { emptyProfileData, profileDataSchema, SECTION_KEYS, SECTION_LAYOUTS, usernameSchema } from "./schema";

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

  it.each(["app", "login", "auth", "demo", "not-found", "dev", "preview", "s", "media"])(
    "reserves the route name %s",
    (u) => {
      expect(usernameSchema.safeParse(u).success).toBe(false);
    },
  );
});

describe("profileDataSchema", () => {
  it("fills defaults for an empty object", () => {
    const d = emptyProfileData();
    expect(d.basics.name).toBe("");
    expect(d.basics.showPhone).toBe(false);
    expect(d.views.recruiter.hidden).toEqual(["services", "testimonials"]);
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

describe("site model", () => {
  const legacy = {
    basics: { name: "Ananya Rao" },
    highlights: [{ id: "h1", value: "40%", label: "faster checkout" }],
    experience: [{ id: "e1", company: "Razorpay", role: "Designer" }],
    projects: [
      { id: "p1", title: "Checkout", link: "https://checkout.example.com", imageUrl: "https://img.example.com/a.png" },
      { id: "p2", title: "Ledger", link: "https://github.com/ananya/ledger" },
      { id: "p3", title: "Internal tool", problem: "Slow reviews" },
    ],
    skills: ["Figma"],
    views: {
      recruiter: ["experience", "projects", "highlights", "skills"],
      client: ["projects", "services", "testimonials"],
    },
  };

  it("gives a new profile projects, experience and contact, with optional sections hidden", () => {
    const shown = emptyProfileData()
      .site.sections.filter((s) => !s.hidden)
      .map((s) => s.key);
    expect(shown).toEqual(["projects", "experience", "contact"]);
  });

  it("builds a site for a record saved before sections existed, in its old recruiter order", () => {
    const d = profileDataSchema.parse(legacy);
    const order = d.site.sections.map((s) => s.key);
    expect(order.slice(0, 4)).toEqual(["experience", "projects", "highlights", "skills"]);
    expect(new Set(order).size).toBe(SECTION_KEYS.length);
    expect(d.experience[0].company).toBe("Razorpay");
  });

  it("turns highlights on for owners who wrote some, and off for those who did not", () => {
    const withHighlights = profileDataSchema.parse(legacy);
    expect(withHighlights.site.sections.find((s) => s.key === "highlights")?.hidden).toBe(false);
    const without = profileDataSchema.parse({ ...legacy, highlights: [] });
    expect(without.site.sections.find((s) => s.key === "highlights")?.hidden).toBe(true);
  });

  it("converts a legacy view list into the sections that view hides", () => {
    const d = profileDataSchema.parse(legacy);
    expect(d.views.client.hidden).toEqual(
      expect.arrayContaining(["experience", "highlights", "skills", "education", "certifications"]),
    );
    expect(d.views.client.hidden).not.toContain("projects");
    expect(d.views.client.hidden).not.toContain("contact");
  });

  it("keeps a pasted image address on legacy projects", () => {
    expect(profileDataSchema.parse(legacy).projects[0].imageUrl).toBe("https://img.example.com/a.png");
  });

  it("works out each legacy project's kind from its link", () => {
    expect(profileDataSchema.parse(legacy).projects.map((p) => p.kind)).toEqual(["site", "repo", "writeup"]);
  });

  it("falls back to a section's default layout for an unknown layout key", () => {
    const d = profileDataSchema.parse({ site: { sections: [{ key: "projects", hidden: false, layout: "zigzag" }] } });
    expect(d.site.sections.find((s) => s.key === "projects")?.layout).toBe(SECTION_LAYOUTS.projects[0]);
  });

  it("completes a partial section list so every section appears exactly once", () => {
    const d = profileDataSchema.parse({ site: { sections: [{ key: "skills", hidden: false, layout: "tags" }] } });
    expect(d.site.sections[0].key).toBe("skills");
    expect(d.site.sections).toHaveLength(SECTION_KEYS.length);
  });

  it("round-trips a saved site unchanged", () => {
    const once = profileDataSchema.parse(legacy);
    expect(profileDataSchema.parse(once)).toEqual(once);
  });
});
