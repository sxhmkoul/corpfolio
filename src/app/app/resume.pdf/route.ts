import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { renderResumePdf } from "@/lib/pdf/resume";
import { pdfResponse } from "@/lib/pdf/response";
import { VIEW_KEYS, type ViewKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";
import { store } from "@/lib/store";

/** The owner's own PDF, for attaching to applications. ?confidential=1 includes NDA details. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in to download your résumé.", { status: 401 });
  const p = await store.getProfileByUser(user.id);
  if (!p) return new Response("You don't have a profile yet.", { status: 404 });

  const q = request.nextUrl.searchParams;
  const requested = q.get("view") as ViewKey | null;
  const view = requested && VIEW_KEYS.includes(requested) ? requested : p.defaultView;
  const pdf = await renderResumePdf(
    visibleProfile(p.data, view, { showConfidential: q.get("confidential") === "1" }),
    `${siteUrl()}/${p.username}`,
  );
  return pdfResponse(pdf, p.data.basics.name, p.username);
}
