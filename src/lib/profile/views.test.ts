import { describe, expect, it } from "vitest";
import { profileDataSchema } from "./schema";
import { dateRange, displayCompany, hasContent, visibleProfile } from "./views";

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

  it("lists only the view's sections that have content, in the view's order", () => {
    expect(visibleProfile(data, "recruiter").sections).toEqual(["experience", "projects", "skills"]);
    expect(visibleProfile(data, "client").sections).toEqual(["projects", "skills"]);
  });

  it("drops the projects section when every project is confidential", () => {
    const onlySecret = profileDataSchema.parse({ ...data, projects: [data.projects[1]] });
    expect(visibleProfile(onlySecret, "recruiter").sections).not.toContain("projects");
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
