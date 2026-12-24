import type { ProfileData, SectionKey } from "@/lib/profile/schema";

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
  gallery: "Gallery",
  compare: "Before and after",
  video: "Video",
  logos: "Worked with",
  now: "Working on now",
  faq: "Questions",
  booking: "Book a call",
  contact: "Contact",
};

/** A section's heading on this site: the owner's own, or the standard one. */
export const sectionHeading = (data: ProfileData, key: SectionKey) =>
  data.site.sections.find((s) => s.key === key)?.title || SITE_HEADINGS[key];
