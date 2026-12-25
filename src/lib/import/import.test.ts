import { describe, expect, it } from "vitest";
import { emptyProfileData, profileDataSchema } from "@/lib/profile/schema";
import resume from "./fixtures/two-job-resume.json";
import linkedin from "./fixtures/linkedin-export.json";
import { mergeImport } from "./map";
import { extractionSchema, importRefusal, isPdf, type Extraction } from "./schema";

let n = 0;
const newId = () => `id${++n}`;
const empty: Extraction = extractionSchema.parse({
  name: "",
  headline: "",
  summary: "",
  location: "",
  email: "",
  phone: "",
  links: [],
  experience: [],
  education: [],
  skills: [],
  certifications: [],
  projects: [],
});

describe("mergeImport", () => {
  it("maps a two-job résumé onto an empty profile", () => {
    const { data, filled } = mergeImport(emptyProfileData(), extractionSchema.parse(resume), newId);
    expect(data.basics.name).toBe("Meera Iyer");
    expect(data.experience.map((e) => [e.role, e.start, e.end])).toEqual([
      ["Senior backend engineer", "Mar 2021", ""],
      ["Backend engineer", "2018", "Feb 2021"],
    ]);
    expect(data.experience[0]!.bullets).toHaveLength(2);
    expect(data.education[0]!.degree).toBe("B.Tech, Computer Engineering");
    expect(data.skills).toEqual(["Go", "PostgreSQL", "Kafka", "Distributed systems"]);
    expect(data.certifications[0]!.issuer).toBe("Amazon Web Services");
    expect(filled).toEqual(expect.arrayContaining(["name", "experience", "education", "skills", "links"]));
  });

  it("keeps only web links, adding the scheme where the PDF left it out", () => {
    const { data } = mergeImport(emptyProfileData(), extractionSchema.parse(resume), newId);
    expect(data.basics.links.map((l) => l.url)).toEqual([
      "https://github.com/meera-example",
      "https://meera.example.dev/writing",
    ]);
  });

  it("turns a named project into a draft whose link decides its kind", () => {
    const { data } = mergeImport(emptyProfileData(), extractionSchema.parse(resume), newId);
    expect(data.projects[0]).toMatchObject({
      title: "Open-source UPI mock server",
      kind: "repo",
      work: expect.stringContaining("UPI"),
    });
  });

  it("keeps only as many skills as a profile allows", () => {
    const { data } = mergeImport(emptyProfileData(), extractionSchema.parse(linkedin), newId);
    expect(data.skills).toHaveLength(40);
    expect(() => profileDataSchema.parse(data)).not.toThrow();
  });

  it("never overwrites what the owner already typed", () => {
    const current = profileDataSchema.parse({
      basics: { headline: "Payments engineer who ships", name: "Meera" },
      skills: ["Rust"],
    });
    const { data, filled } = mergeImport(current, extractionSchema.parse(resume), newId);
    expect(data.basics.headline).toBe("Payments engineer who ships");
    expect(data.basics.name).toBe("Meera");
    expect(data.skills).toEqual(["Rust"]);
    expect(filled).not.toContain("headline");
    expect(data.basics.location).toBe("Pune, India");
  });

  it("clips values longer than the profile allows instead of failing (AE4 guard)", () => {
    const long = {
      ...empty,
      headline: "x".repeat(500),
      experience: [{ ...resume.experience[0]!, bullets: ["y".repeat(900)] }],
    };
    const { data } = mergeImport(emptyProfileData(), extractionSchema.parse(long), newId);
    expect(data.basics.headline).toHaveLength(140);
    expect(data.experience[0]!.bullets[0]).toHaveLength(300);
  });

  it("fills nothing from an extraction with no usable fields (AE4)", () => {
    const { data, filled } = mergeImport(emptyProfileData(), empty, newId);
    expect(filled).toEqual([]);
    expect(data).toEqual(emptyProfileData());
  });
});

describe("isPdf", () => {
  it("accepts the PDF signature and rejects a JPEG named .pdf", () => {
    expect(isPdf(new TextEncoder().encode("%PDF-1.7\n..."))).toBe(true);
    expect(isPdf(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe(false);
    expect(isPdf(new Uint8Array())).toBe(false);
  });
});

describe("importRefusal", () => {
  const pdf = new TextEncoder().encode("%PDF-1.7\n");
  const go = { available: true, size: pdf.byteLength, bytes: pdf, usedToday: 0 };

  it("lets a PDF through when import is available and under the daily limit", () => {
    expect(importRefusal(go)).toBeNull();
  });
  it("says import is unavailable when no API key is configured", () => {
    expect(importRefusal({ ...go, available: false })).toMatch(/isn't set up/);
  });
  it("refuses a 12 MB file without reading it", () => {
    expect(importRefusal({ ...go, size: 12 * 1024 * 1024, bytes: null })).toMatch(/up to 10 MB/);
  });
  it("refuses a JPEG named .pdf", () => {
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
    expect(importRefusal({ ...go, size: jpeg.byteLength, bytes: jpeg })).toMatch(/isn't a PDF/);
  });
  it("refuses the eleventh import in a day", () => {
    expect(importRefusal({ ...go, usedToday: 9 })).toBeNull();
    expect(importRefusal({ ...go, usedToday: 10 })).toMatch(/imported 10 PDFs today/);
  });
});
