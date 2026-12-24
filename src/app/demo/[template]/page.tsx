import Link from "next/link";
import { notFound } from "next/navigation";
import { siteCard } from "@/components/site/card";
import { Site } from "@/components/site/site";
import { buttonVariants } from "@/components/ui/button";
import { siteUrl } from "@/lib/config";
import { sampleProfile } from "@/lib/profile/sample";
import { TEMPLATE_INFO, TEMPLATE_KEYS, type TemplateKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return TEMPLATE_KEYS.map((template) => ({ template }));
}

export const metadata = {
  title: "Example profile · Corpfolio",
  description: "A portfolio site made with Corpfolio, in three themes. Fill in your profile once and get your own.",
};

export default async function DemoPage({ params }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  if (!TEMPLATE_KEYS.includes(template as TemplateKey)) notFound();
  // The example shows every section, including private work, so each layout has content.
  const profile = visibleProfile(sampleProfile, "recruiter", { showConfidential: true });

  return (
    <>
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 border-b border-rule bg-card px-3 py-1.5 text-small sm:px-4">
        <Link href="/" className="flex h-11 items-center font-bold underline-offset-4 hover:underline max-sm:hidden">
          Corpfolio
        </Link>
        <span className="text-slate max-sm:hidden">Example site in</span>
        <nav aria-label="Themes" className="flex flex-wrap">
          {TEMPLATE_KEYS.map((t) => (
            <Link
              key={t}
              href={`/demo/${t}`}
              aria-current={t === template ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center px-2.5 transition-colors sm:px-3",
                t === template ? "bg-ink text-white" : "hover:bg-ink/10",
              )}
            >
              {TEMPLATE_INFO[t].name}
            </Link>
          ))}
        </nav>
        <Link href="/login" className={cn(buttonVariants(), "ml-auto min-h-11 px-3 sm:px-4")}>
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
