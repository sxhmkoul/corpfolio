import { siteUrl } from "@/lib/config";
import { renderResumePdf } from "@/lib/pdf/resume";
import { pdfResponse } from "@/lib/pdf/response";
import { resolveShareLink } from "@/lib/profile/public";
import { visibleProfile } from "@/lib/profile/views";

export async function GET(_request: Request, ctx: RouteContext<"/[username]/s/[token]/resume.pdf">) {
  const { username, token } = await ctx.params;
  const result = await resolveShareLink(username, token);
  if (result.status !== "ok") return new Response("This link no longer works.", { status: 404 });

  const { profile, link } = result;
  const pdf = await renderResumePdf(
    visibleProfile(profile.data, link.view, { showConfidential: link.showConfidential }),
    `${siteUrl()}/${profile.username}/s/${link.token}`,
  );
  return pdfResponse(pdf, profile.data.basics.name, profile.username);
}
