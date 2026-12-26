import { describe, expect, it } from "vitest";
import { profileDataSchema, SECTION_KEYS, SECTION_LAYOUTS, type ProfileData, type SectionKey } from "./schema";
import { addableTo, dateRange, displayCompany, hasContent, onSite, visibleProfile } from "./views";

const data = profileDataSchema.parse({
  basics: { name: "Ananya Rao", phone: "+91 98765 43210", showPhone: false },
  experience: [
    { id: "e1", company: "Razorpay", role: "Designer" },
    { id: "e2", company: "Stealth Bank", companyDescription: "A Series B fintech", confidential: true, role: "Lead" },
    { id: "e3", company: "Hush Co", confidential: true, role: "Intern" },
  ],
  projects: [
    { id: "p1", title: "Public checkout" },
    { id: "p2", title: "Secret ledger", confidential: true },
  ],
  services: [],
  skills: ["Figma"],
});

/** The same data with exactly these sections shown, in this order. */
function withSite(d: ProfileData, shown: SectionKey[]): ProfileData {
  const rest = SECTION_KEYS.filter((k) => !shown.includes(k));
  return profileDataSchema.parse({
    ...d,
    site: {
      sections: [
        ...shown.map((key) => ({ key, hidden: false, layout: SECTION_LAYOUTS[key][0] })),
        ...rest.map((key) => ({ key, hidden: true, layout: SECTION_LAYOUTS[key][0] })),
      ],
    },
  });
}

describe("visibleProfile", () => {
  it("hides confidential companies and projects by default", () => {
    const v = visibleProfile(data, "recruiter");
    expect(v.data.experience.map((e) => e.company)).toEqual(["Razorpay", "A Series B fintech", "Confidential company"]);
    expect(v.data.projects.map((p) => p.title)).toEqual(["Public checkout"]);
    expect(v.showConfidential).toBe(false);
  });

  it("shows confidential work on a link that allows it", () => {
    const v = visibleProfile(data, "recruiter", { showConfidential: true });
    expect(v.data.experience.map((e) => e.company)).toEqual(["Razorpay", "Stealth Bank", "Hush Co"]);
    expect(v.data.projects).toHaveLength(2);
  });

  it("never leaks the phone number unless the owner chose to show it", () => {
    expect(visibleProfile(data, "recruiter").data.basics.phone).toBe("");
    const shown = profileDataSchema.parse({ ...data, basics: { ...data.basics, showPhone: true } });
    expect(visibleProfile(shown, "recruiter").data.basics.phone).toBe("+91 98765 43210");
  });

  it("does not change the stored profile", () => {
    visibleProfile(data, "recruiter");
    expect(data.experience[1].company).toBe("Stealth Bank");
    expect(data.basics.phone).toBe("+91 98765 43210");
  });

  it("lists the site's visible sections that have content, in site order, minus the view's hidden ones", () => {
    const withSkills = withSite(data, ["projects", "experience", "skills", "contact"]);
    expect(visibleProfile(withSkills, "recruiter").sections).toEqual(["projects", "experience", "skills", "contact"]);
    expect(visibleProfile(withSkills, "client").sections).toEqual(["projects", "skills", "contact"]);
  });

  it("keeps the owner's order in every view, hiding only what that view hides", () => {
    const d = profileDataSchema.parse({
      ...withSite(data, ["services", "projects", "experience", "contact"]),
      services: [{ id: "s1", name: "Audits" }],
    });
    expect(visibleProfile(d, "recruiter").sections).toEqual(["projects", "experience", "contact"]);
    expect(visibleProfile(d, "client").sections).toEqual(["services", "projects", "contact"]);
  });

  it("leaves out sections the owner hid", () => {
    const d = withSite(data, ["projects", "contact"]);
    expect(visibleProfile(d, "recruiter").sections).toEqual(["projects", "contact"]);
  });

  it("drops the projects section when every project is confidential", () => {
    const onlySecret = profileDataSchema.parse({ ...data, projects: [data.projects[1]] });
    expect(visibleProfile(onlySecret, "recruiter").sections).not.toContain("projects");
  });

  it("shows a confidential write-up only on links that allow confidential work", () => {
    const d = profileDataSchema.parse({
      ...data,
      projects: [{ id: "w1", kind: "writeup", title: "Bank migration", confidential: true }],
    });
    expect(visibleProfile(d, "recruiter").sections).not.toContain("projects");
    expect(visibleProfile(d, "recruiter", { showConfidential: true }).sections).toContain("projects");
  });

  it("returns no sections for an empty profile, so templates can show an empty state", () => {
    expect(visibleProfile(profileDataSchema.parse({}), "client").sections).toEqual([]);
  });
});

describe("helpers", () => {
  it("hasContent checks arrays", () => {
    expect(hasContent(data, "skills")).toBe(true);
    expect(hasContent(data, "services")).toBe(false);
  });

  it("hasContent treats contact as filled once there is a name or email", () => {
    expect(hasContent(data, "contact")).toBe(true);
    expect(hasContent(profileDataSchema.parse({}), "contact")).toBe(false);
  });

  it("displayCompany follows the confidential flag", () => {
    expect(displayCompany(data.experience[1], false)).toBe("A Series B fintech");
    expect(displayCompany(data.experience[1], true)).toBe("Stealth Bank");
  });

  it("dateRange formats open and closed ranges", () => {
    expect(dateRange("", "")).toBe("");
    expect(dateRange("2021", "")).toBe("2021 – present");
    expect(dateRange("", "2020")).toBe("2020");
    expect(dateRange("2019", "2021")).toBe("2019 – 2021");
  });
});

describe("onSite", () => {
  const site = (shown: SectionKey[], extra: object = {}) =>
    withSite(profileDataSchema.parse({ ...data, ...extra }), shown);

  it("says why readers of the public page don't see a section", () => {
    expect(onSite(site(["skills"]), "skills", "recruiter")).toBe("shown");
    expect(onSite(site([]), "skills", "recruiter")).toBe("off");
    expect(onSite(site(["services"]), "services", "client")).toBe("empty");
    const services = [{ id: "s1", name: "Audit" }];
    expect(onSite(site(["services"], { services }), "services", "recruiter")).toBe("view");
    expect(onSite(site(["services"], { services }), "services", "client")).toBe("shown");
    const projects = [{ id: "p1", title: "Secret", confidential: true }];
    expect(onSite(site(["projects"], { projects }), "projects", "recruiter")).toBe("confidential");
  });
});

describe("addableTo", () => {
  it("offers what the page lacks: hidden, empty, or left out of this view", () => {
    const services = [{ id: "s1", name: "Audit" }];
    const page = withSite(profileDataSchema.parse({ ...data, services }), ["experience", "services", "writing"]);
    expect(addableTo(page, "recruiter")).toEqual(expect.arrayContaining(["services", "writing", "skills", "faq"]));
    expect(addableTo(page, "recruiter")).not.toContain("experience");
    expect(addableTo(page, "client")).not.toContain("services");
  });
  it("leaves out a section readers couldn't see anyway", () => {
    const projects = [{ id: "p1", title: "Secret", confidential: true }];
    expect(addableTo(withSite(profileDataSchema.parse({ ...data, projects }), []), "recruiter")).not.toContain(
      "projects",
    );
  });
});

describe("a broken email", () => {
  it.each(["ananya@", "ananya@example", "a b@example.com", "ananya.example.com"])(
    "%s never reaches a page",
    (email) => {
      expect(visibleProfile(profileDataSchema.parse({ basics: { email } }), "recruiter").data.basics.email).toBe("");
    },
  );
  it("leaves a working one alone", () => {
    const d = profileDataSchema.parse({ basics: { email: "ananya+jobs@mail.example.co.in" } });
    expect(visibleProfile(d, "recruiter").data.basics.email).toBe("ananya+jobs@mail.example.co.in");
  });
});
