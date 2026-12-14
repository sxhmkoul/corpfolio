import type { SectionKey } from "@/lib/profile/schema";

/** Section headings as readers see them on the site (the editor uses SECTION_LABELS). */
export const SITE_HEADINGS: Record<SectionKey, string> = {
  projects: "Work",
  experience: "Experience",
  highlights: "Highlights",
  services: "Services",
  testimonials: "What people say",
  skills: "Skills and tools",
  writing: "Writing and talks",
  education: "Education",
  certifications: "Certifications",
  contact: "Contact",
};
