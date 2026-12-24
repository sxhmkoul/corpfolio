import { describe, expect, it } from "vitest";
import {
  emptyProfileData,
  profileDataSchema,
  SECTION_KEYS,
  SECTION_LAYOUTS,
  usernameSchema,
  WIDGET_KEYS,
} from "./schema";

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
    const highlights = Array.from({ length: 7 }, (_, i) => ({ id: `h${i}`, value: "1", label: "x" }));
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

  it("gives a new profile its key numbers, projects, experience and contact, with optional sections hidden", () => {
    const shown = emptyProfileData()
      .site.sections.filter((s) => !s.hidden)
      .map((s) => s.key);
    expect(shown).toEqual(["highlights", "projects", "experience", "contact"]);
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

  it("gives a site saved before section designs the look it already had", () => {
    const site = profileDataSchema.parse({
      site: { sections: [{ key: "projects", hidden: false, layout: "stack" }] },
    }).site;
    expect(site).toMatchObject({
      header: { layout: "bar" },
      hero: { layout: "standard", surface: "plain", space: "normal", image: "" },
      footer: { layout: "line" },
    });
    expect(site.sections[0]).toEqual({
      key: "projects",
      hidden: false,
      layout: "stack",
      title: "",
      image: "",
      surface: "plain",
      heading: "above",
      divider: "line",
      width: "normal",
      space: "normal",
      enter: "none",
    });
  });

  it("falls back, choice by choice, for designs this version doesn't know", () => {
    const { site } = profileDataSchema.parse({
      site: {
        header: "tall",
        hero: { layout: "hologram", surface: "tint", image: 7 },
        footer: null,
        sections: [{ key: "skills", surface: "neon", heading: "large", enter: "explode", title: "x".repeat(99) }],
      },
    });
    expect(site.header.layout).toBe("bar");
    expect(site.footer.layout).toBe("line");
    expect(site.hero).toMatchObject({ layout: "standard", surface: "tint", image: "" });
    expect(site.sections[0]).toMatchObject({
      key: "skills",
      hidden: false,
      surface: "plain",
      heading: "large",
      enter: "none",
      title: "",
    });
  });

  it("adds the widgets to an older site switched off, so nothing on it changes", () => {
    const d = profileDataSchema.parse({ site: { sections: [{ key: "projects" }, { key: "contact" }] } });
    for (const key of WIDGET_KEYS) expect(d.site.sections.find((s) => s.key === key)?.hidden).toBe(true);
    expect(d).toMatchObject({ gallery: [], compare: [], video: [], logos: [], now: [], faq: [], booking: { url: "" } });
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
