import { siteUrl } from "@/lib/config";
import { cardFront, renderCardImage } from "@/lib/og/card-image";
import { resolveShareLink } from "@/lib/profile/public";

/**
 * The link preview for a private link: the same card, drawn on each request. Not found once the
 * link is turned off or expired. Its QR leads to this private link, so scanning it works even
 * while the public site is off.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ username: string; token: string }> }) {
  const { username, token } = await params;
  const result = await resolveShareLink(username, token);
  if (result.status !== "ok") return new Response("Not found", { status: 404 });
  const p = result.profile;
  return renderCardImage(cardFront(p.data, { username: p.username, qrUrl: `${siteUrl()}/${p.username}/s/${token}` }));
}
