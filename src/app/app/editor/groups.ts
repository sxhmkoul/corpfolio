import type { SectionKey } from "@/lib/profile/schema";

/** Sections whose content is edited in another section's group. */
const SHARED: Partial<Record<SectionKey, string>> = { certifications: "education", contact: "contact" };

/** The id of the editor group that holds a section's content. */
export const groupFor = (key: SectionKey) => `group-${SHARED[key] ?? key}`;

/** The editor's rows in four sets: how the page looks, what it needs, what backs it up, and what it can add. */
export const EDITOR_SETS = {
  design: { title: "Design", hint: "How your site looks, and who sees what." },
  essentials: { title: "Essentials", hint: "Who you are, how to reach you, and your work." },
  proof: { title: "Proof", hint: "Numbers, words and names that back it up." },
  extras: { title: "Extras", hint: "Add the ones that suit you." },
} as const;
export type EditorSet = keyof typeof EDITOR_SETS;
