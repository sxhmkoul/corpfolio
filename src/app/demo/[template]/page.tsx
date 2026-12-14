import Link from "next/link";
import { notFound } from "next/navigation";
import { siteCard } from "@/components/site/card";
import { Site } from "@/components/site/site";
import { siteUrl } from "@/lib/config";
import { sampleProfile } from "@/lib/profile/sample";
import { TEMPLATE_INFO, TEMPLATE_KEYS, type TemplateKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";

export function generateStaticParams() {
  return TEMPLATE_KEYS.map((template) => ({ template }));
}

export const metadata = { title: "Example profile · Corpfolio" };

export default async function DemoPage({ params }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  if (!TEMPLATE_KEYS.includes(template as TemplateKey)) notFound();
  // The example shows every section, including private work, so each layout has content.
  const profile = visibleProfile(sampleProfile, "recruiter", { showConfidential: true });

  return (
    <>
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule bg-card/95 px-4 py-2.5 text-small backdrop-blur">
        <Link href="/" className="font-bold">
          Corpfolio
        </Link>
        <span className="text-slate">Example site in</span>
        <nav aria-label="Themes" className="flex gap-1">
          {TEMPLATE_KEYS.map((t) => (
            <Link
              key={t}
              href={`/demo/${t}`}
              aria-current={t === template ? "page" : undefined}
              className={`rounded px-2.5 py-1 ${t === template ? "bg-ink text-white" : "hover:bg-porcelain"}`}
            >
              {TEMPLATE_INFO[t].name}
            </Link>
          ))}
        </nav>
        <Link href="/login" className="ml-auto rounded-md bg-postbox px-3.5 py-1.5 font-semibold text-white">
          Make yours
        </Link>
      </div>
      <Site
        theme={template as TemplateKey}
        profile={profile}
        username="ananya"
        updatedAt="2026-12-01T00:00:00.000Z"
        links={{ pdf: "/demo/resume.pdf", vcf: "/demo/contact.vcf" }}
        card={await siteCard(profile.data, "ananya", `${siteUrl()}/demo/${template}`)}
      />
    </>
  );
}
