import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { media } from "@/lib/media";
import { mediaKeysIn } from "@/lib/media/validate";
import { store } from "@/lib/store";

const absolute = (url: string) => (url.startsWith("/") ? `${siteUrl()}${url}` : url);

/** Everything we hold for your profile, as JSON. Always available, always free. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in to export your data.", { status: 401 });
  const profile = await store.getProfileByUser(user.id);
  if (!profile) return new Response("You don't have a profile yet.", { status: 404 });
  const shareLinks = await store.listShareLinks(user.id);

  const body = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      format: "corpfolio-export/1",
      username: profile.username,
      template: profile.template,
      defaultView: profile.defaultView,
      published: profile.published,
      profile: profile.data,
      // Every stored image the profile uses, by the key the profile refers to, with where to download it.
      images: mediaKeysIn(profile.data).map((key) => ({ key, url: absolute(media.url(key)) })),
      shareLinks: shareLinks.map((l) => ({
        label: l.label,
        view: l.view,
        showConfidential: l.showConfidential,
        expiresAt: l.expiresAt,
        revokedAt: l.revokedAt,
        createdAt: l.createdAt,
        openCount: l.openCount,
        firstOpenedAt: l.firstOpenedAt,
        lastOpenedAt: l.lastOpenedAt,
      })),
    },
    null,
    2,
  );

  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="corpfolio-${profile.username}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
