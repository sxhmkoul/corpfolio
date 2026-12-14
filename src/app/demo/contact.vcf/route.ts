import { siteUrl } from "@/lib/config";
import { sampleProfile } from "@/lib/profile/sample";
import { buildVCard } from "@/lib/vcard";

export function GET() {
  return new Response(buildVCard(sampleProfile, `${siteUrl()}/demo/minimal`), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="example.vcf"',
    },
  });
}
