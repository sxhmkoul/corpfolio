import type { ArtworkKey, Surface } from "@/lib/profile/site-options";
import type { VisibleProfile } from "@/lib/profile/views";
import type { Tone } from "./artwork";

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
  /** The sculpture this site wears, and which of its pictures each background needs. Null when it wears none. */
  art: { key: ArtworkKey; tones: Record<Surface, Tone> } | null;
  /** The business card hint's colour, fixed from the resolved theme so owner CSS cannot change it. */
  cardCaption?: string;
};

export type SectionProps = { ctx: SiteContext; layout: string };
