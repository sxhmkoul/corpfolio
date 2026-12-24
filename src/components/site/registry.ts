import type { SectionKey } from "@/lib/profile/schema";
import { Booking } from "./sections/booking";
import { Compare } from "./sections/compare";
import { Contact } from "./sections/contact";
import { Experience } from "./sections/experience";
import { Gallery } from "./sections/gallery";
import { Highlights } from "./sections/highlights";
import { Projects } from "./sections/projects";
import { Certifications, Education } from "./sections/records";
import { Services } from "./sections/services";
import { Skills } from "./sections/skills";
import { Testimonials } from "./sections/testimonials";
import { Writing } from "./sections/writing";
import type { SectionProps } from "./types";

/** Each section's component. It picks its markup from the layout key it is given. */
export const SECTIONS: Record<SectionKey, (props: SectionProps) => React.ReactNode> = {
  projects: Projects,
  experience: Experience,
  highlights: Highlights,
  services: Services,
  testimonials: Testimonials,
  skills: Skills,
  writing: Writing,
  education: Education,
  certifications: Certifications,
  gallery: Gallery,
  compare: Compare,
  booking: Booking,
  contact: Contact,
};
