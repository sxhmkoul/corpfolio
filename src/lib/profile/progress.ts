import type { ProfileData } from "./schema";

/**
 * The short first run: the few things a reader needs before the page is worth
 * sending. Everything else in the editor is optional depth.
 */
export type SetupStepKey = "basics" | "highlights" | "work" | "contact" | "publish";

export type SetupStep = { key: SetupStepKey; label: string; hint: string; done: boolean };

export function setupSteps(data: ProfileData, published: boolean): SetupStep[] {
  const b = data.basics;
  return [
    {
      key: "basics",
      label: "Add your name and headline",
      hint: "What you do and for whom, in one line.",
      done: Boolean(b.name.trim() && b.headline.trim()),
    },
    {
      key: "highlights",
      label: "Add one result with a number",
      hint: "Readers look at the top of the page first.",
      done: data.highlights.some((h) => h.value.trim() && h.label.trim()),
    },
    {
      key: "work",
      label: "Add a role or a project",
      hint: "Where you worked, or one piece of work you're proud of.",
      done: data.experience.some((e) => e.role.trim() || e.company.trim()) || data.projects.some((p) => p.title.trim()),
    },
    {
      key: "contact",
      label: "Add a way to reach you",
      hint: "An email address or a link such as LinkedIn.",
      done: Boolean(b.email.trim() || b.links.some((l) => l.url.trim())),
    },
    {
      key: "publish",
      label: "Publish your page",
      hint: "Turns on your public link. Private links work either way.",
      done: published,
    },
  ];
}

export function isSetupComplete(data: ProfileData, published: boolean): boolean {
  return setupSteps(data, published).every((s) => s.done);
}
