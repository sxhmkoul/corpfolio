import type { SectionKey } from "@/lib/profile/schema";
import { Booking } from "./sections/booking";
import { Compare } from "./sections/compare";
import { Contact } from "./sections/contact";
import { Experience } from "./sections/experience";
import { Faq } from "./sections/faq";
import { Gallery } from "./sections/gallery";
import { Highlights } from "./sections/highlights";
import { Logos } from "./sections/logos";
import { Now } from "./sections/now";
import { Projects } from "./sections/projects";
import { Certifications, Education } from "./sections/records";
import { Services } from "./sections/services";
import { Skills } from "./sections/skills";
import { Testimonials } from "./sections/testimonials";
import { Video } from "./sections/video";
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
  video: Video,
  logos: Logos,
  now: Now,
  faq: Faq,
  booking: Booking,
  contact: Contact,
};
