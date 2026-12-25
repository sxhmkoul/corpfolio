import { isEmail } from "./format";
import type { ProfileData } from "./schema";

/**
 * The short first run. A page can go live with a name, a headline and a way to reach its owner; one result
 * and one piece of work make it stronger, and can be added after the link is out.
 */
export type SetupStepKey = "basics" | "contact" | "publish" | "work" | "highlights";

export type SetupStep = {
  key: SetupStepKey;
  label: string;
  hint: string;
  done: boolean;
  /** False for the steps that improve a page but don't hold it back. */
  needed: boolean;
};

export function setupSteps(data: ProfileData, published: boolean): SetupStep[] {
  const b = data.basics;
  return [
    {
      key: "basics",
      label: "Add your name and headline",
      hint: "What you do and for whom, in one line.",
      done: Boolean(b.name.trim() && b.headline.trim()),
      needed: true,
    },
    {
      key: "contact",
      label: "Add a way to reach you",
      hint: "An email address or a link such as LinkedIn.",
      done: isEmail(b.email) || b.links.some((l) => l.url.trim()),
      needed: true,
    },
    {
      key: "publish",
      label: "Publish your page",
      hint: "Turns on your public link. You can keep editing after.",
      done: published,
      needed: true,
    },
    {
      key: "work",
      label: "Add a role or a project",
      hint: "Where you worked, or one piece of work you're proud of.",
      done: data.experience.some((e) => e.role.trim() || e.company.trim()) || data.projects.some((p) => p.title.trim()),
      needed: false,
    },
    {
      key: "highlights",
      label: "Add one result with a number",
      hint: "Readers look at the top of the page first.",
      done: data.highlights.some((h) => h.value.trim() && h.label.trim()),
      needed: false,
    },
  ];
}

/** Whether the page is out with what it needs. Returning owners then land on their links, not the editor. */
export function isSetupComplete(data: ProfileData, published: boolean): boolean {
  return setupSteps(data, published).every((s) => s.done || !s.needed);
}
