import type { NextRequest } from "next/server";
import { siteUrl } from "@/lib/config";
import { getPublishedProfile, resolveShareLink } from "@/lib/profile/public";
import { buildVCard } from "@/lib/vcard";

/**
 * "Save contact". Public profiles serve it to anyone. An unpublished profile
 * serves it only with a working private-link token (?t=...).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/[username]/contact.vcf">) {
  const { username } = await ctx.params;
  const token = request.nextUrl.searchParams.get("t");

  let profile = await getPublishedProfile(username);
  if (!profile && token) {
    const result = await resolveShareLink(username, token);
    if (result.status === "ok") profile = result.profile;
  }
  if (!profile) return new Response("Profile not found", { status: 404 });

  return new Response(buildVCard(profile.data, `${siteUrl()}/${profile.username}`), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${profile.username}.vcf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
