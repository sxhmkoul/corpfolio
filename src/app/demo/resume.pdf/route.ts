import { siteUrl } from "@/lib/config";
import { renderResumePdf } from "@/lib/pdf/resume";
import { pdfResponse } from "@/lib/pdf/response";
import { sampleProfile } from "@/lib/profile/sample";
import { visibleProfile } from "@/lib/profile/views";

export async function GET() {
  const pdf = await renderResumePdf(visibleProfile(sampleProfile, "recruiter"), `${siteUrl()}/demo/minimal`);
  return pdfResponse(pdf, sampleProfile.basics.name, "demo");
}
