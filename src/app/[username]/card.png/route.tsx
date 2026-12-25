import { siteUrl } from "@/lib/config";
import { cardFront, renderCardImage } from "@/lib/og/card-image";
import { getPublishedProfile } from "@/lib/profile/public";

/**
 * The link preview for the public address: the front of the owner's card. Not found while the
 * public site is off, so a pasted address shows no card. The page's metadata adds ?v=<card version>,
 * so a changed card gets a new address and chats fetch it afresh.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const p = await getPublishedProfile(username);
  if (!p) return new Response("Not found", { status: 404 });
  const image = await renderCardImage(cardFront(p.data, { username: p.username, qrUrl: `${siteUrl()}/${p.username}` }));
  image.headers.set("Cache-Control", "public, max-age=300");
  return image;
}
