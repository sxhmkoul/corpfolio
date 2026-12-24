import { displayHost, siteUrl } from "@/lib/config";
import { CARD_IMAGE_SIZE, renderCardImage } from "@/lib/og/card-image";
import { cardStyleSchema } from "@/lib/profile/schema";

export const alt = "Corpfolio's business card: one link for your work, wherever it takes you.";
export const size = CARD_IMAGE_SIZE;
export const contentType = "image/png";

/** What a link to Corpfolio itself shows in a chat or a post: a card, like everyone else's. */
export default function Image() {
  return renderCardImage({
    name: "Corpfolio",
    headline: "One link for your work, wherever it takes you.",
    details: ["A page, a PDF résumé and a card", "From one profile, for free"],
    host: displayHost(),
    qrUrl: siteUrl(),
    style: cardStyleSchema.parse({}),
  });
}
