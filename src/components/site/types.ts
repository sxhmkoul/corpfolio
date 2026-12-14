import type { VisibleProfile } from "@/lib/profile/views";

/** What every part of a site needs: the visible profile, the owner's address and the download links. */
export type SiteContext = {
  profile: VisibleProfile;
  username: string;
  updatedAt: string;
  links: { pdf: string; vcf: string };
  /** The owner's business card, for the contact section. */
  card: { qrSvg: string; host: string; details: string[] };
  /** Set on private links: tells the reader the link is private and opens are counted. */
  recipientNote?: string;
};

export type SectionProps = { ctx: SiteContext; layout: string };
