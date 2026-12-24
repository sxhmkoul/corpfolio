import type { SectionKey } from "@/lib/profile/schema";

/** Sections whose content is edited in another section's group. */
const SHARED: Partial<Record<SectionKey, string>> = { certifications: "education", contact: "contact" };

/** The id of the editor group that holds a section's content. */
export const groupFor = (key: SectionKey) => `group-${SHARED[key] ?? key}`;
