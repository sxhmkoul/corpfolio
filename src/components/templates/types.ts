import type { VisibleProfile } from "@/lib/profile/views";

export type TemplateProps = {
  profile: VisibleProfile;
  username: string;
  updatedAt: string;
  links: { pdf: string; vcf: string };
  /** Set on private share links, e.g. "Prepared for Acme". */
  recipientNote?: string;
};
