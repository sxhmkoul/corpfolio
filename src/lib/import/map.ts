import { profileDataSchema, projectSchema, type ProfileData } from "@/lib/profile/schema";
import type { Extraction } from "./schema";

const clip = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);
const nonEmpty = (s: string) => s.trim().length > 0;

/** A web address worth keeping: http(s) only, with the scheme added when the PDF left it out. */
function cleanUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  const withScheme = /^https?:\/\//i.test(s) ? s : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(s) ? `https://${s}` : "";
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href.slice(0, 500) : "";
  } catch {
    return "";
  }
}

export type MergeResult = { data: ProfileData; filled: string[] };

/**
 * Fills the owner's profile from an extraction without overwriting anything they already typed:
 * each empty field takes the extracted value, and each empty list takes the extracted list, clipped
 * to the profile's limits. Returns which parts were filled.
 */
export function mergeImport(current: ProfileData, x: Extraction, newId: () => string): MergeResult {
  const filled: string[] = [];
  const b = { ...current.basics };
  const take = <K extends "name" | "headline" | "summary" | "location" | "email" | "phone">(key: K, max: number) => {
    const value = clip(x[key], max);
    if (!b[key] && value) {
      b[key] = value;
      filled.push(key);
    }
  };
  take("name", 80);
  take("headline", 140);
  take("summary", 800);
  take("location", 80);
  take("email", 200);
  take("phone", 40);

  if (b.links.length === 0) {
    const links = x.links
      .map((l) => ({ id: newId(), label: clip(l.label, 40), url: cleanUrl(l.url) }))
      .filter((l) => l.url)
      .slice(0, 8);
    if (links.length) {
      b.links = links;
      filled.push("links");
    }
  }

  const next = { ...current, basics: b };
  const fill = <K extends "experience" | "education" | "skills" | "certifications" | "projects">(
    key: K,
    items: ProfileData[K],
  ) => {
    if (current[key].length === 0 && items.length > 0) {
      (next as ProfileData)[key] = items;
      filled.push(key);
    }
  };

  fill(
    "experience",
    x.experience
      .filter((e) => nonEmpty(e.role) || nonEmpty(e.company))
      .slice(0, 20)
      .map((e) => ({
        id: newId(),
        company: clip(e.company, 80),
        companyDescription: "",
        confidential: false,
        role: clip(e.role, 80),
        start: clip(e.start, 20),
        end: clip(e.end, 20),
        location: clip(e.location, 80),
        bullets: e.bullets
          .map((t) => clip(t, 300))
          .filter(Boolean)
          .slice(0, 12),
      })),
  );
  fill(
    "education",
    x.education
      .filter((e) => nonEmpty(e.school) || nonEmpty(e.degree))
      .slice(0, 8)
      .map((e) => ({
        id: newId(),
        school: clip(e.school, 120),
        degree: clip(e.degree, 120),
        start: clip(e.start, 20),
        end: clip(e.end, 20),
      })),
  );
  const seen = new Set<string>();
  fill(
    "skills",
    x.skills
      .map((s) => clip(s, 40))
      .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
      .slice(0, 40),
  );
  fill(
    "certifications",
    x.certifications
      .filter((c) => nonEmpty(c.name))
      .slice(0, 12)
      .map((c) => ({ id: newId(), name: clip(c.name, 120), issuer: clip(c.issuer, 120), year: clip(c.year, 10) })),
  );
  // Projects the PDF names become drafts the owner finishes in setup: the link decides the kind.
  fill(
    "projects",
    x.projects
      .filter((p) => nonEmpty(p.title))
      .slice(0, 6)
      .map((p) =>
        projectSchema.parse({
          id: newId(),
          title: clip(p.title, 100),
          role: clip(p.role, 200),
          link: cleanUrl(p.link),
          work: clip(p.summary, 1200),
        }),
      ),
  );

  return { data: profileDataSchema.parse(next), filled };
}
