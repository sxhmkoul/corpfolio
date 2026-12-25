import type { NextRequest } from "next/server";
import { siteUrl } from "@/lib/config";
import { renderResumePdf } from "@/lib/pdf/resume";
import { pdfResponse } from "@/lib/pdf/response";
import { getPublishedProfile } from "@/lib/profile/public";
import { VIEW_KEYS, type ViewKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";

export async function GET(request: NextRequest, ctx: RouteContext<"/[username]/resume.pdf">) {
  const { username } = await ctx.params;
  const p = await getPublishedProfile(username);
  if (!p) return new Response("Profile not found", { status: 404 });

  const requested = request.nextUrl.searchParams.get("view") as ViewKey | null;
  const view = requested && VIEW_KEYS.includes(requested) ? requested : p.defaultView;

  const pdf = await renderResumePdf(visibleProfile(p.data, view), `${siteUrl()}/${p.username}`);
  return pdfResponse(pdf, p.data.basics.name, p.username);
}
