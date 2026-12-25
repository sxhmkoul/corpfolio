import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { store } from "@/lib/store";
import { buildVCard } from "@/lib/vcard";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  const p = await store.getProfileByUser(user.id);
  if (!p) return new Response("You don't have a profile yet.", { status: 404 });
  return new Response(buildVCard(p.data, `${siteUrl()}/${p.username}`), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${p.username}.vcf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
