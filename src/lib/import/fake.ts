import type { ExtractResult } from "./reading";
import { extractionSchema } from "./schema";

/** Fake mode (CORPFOLIO_FAKE_SERVICES=1): every PDF reads as this two-job résumé. */
export async function fakeExtract(): Promise<ExtractResult> {
  return {
    ok: true,
    extraction: extractionSchema.parse({
      name: "Test Person",
      headline: "Product engineer",
      summary: "Builds small, careful software.",
      location: "Pune, India",
      email: "",
      phone: "",
      links: [],
      experience: [
        {
          company: "Northwind Pay",
          role: "Senior engineer",
          location: "Pune",
          start: "2021",
          end: "",
          bullets: ["Cut failed payments by 38%."],
        },
        { company: "Ledgerline", role: "Engineer", location: "Bengaluru", start: "2018", end: "2021", bullets: [] },
      ],
      education: [{ school: "College of Engineering, Pune", degree: "B.Tech", start: "2014", end: "2018" }],
      skills: ["TypeScript", "PostgreSQL"],
      certifications: [],
      projects: [],
    }),
  };
}
