import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteCard } from "@/components/site/card";
import { Site } from "@/components/site/site";
import { buttonVariants } from "@/components/ui/button";
import { siteUrl } from "@/lib/config";
import { sampleProfile } from "@/lib/profile/sample";
import { firstSite, RECIPES, type LookChoice } from "@/lib/profile/looks";
import { TEMPLATE_INFO, TEMPLATE_KEYS, type TemplateKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";
import { cn } from "@/lib/utils";

/** The look every new site starts with, the one that draws a career to scale, then the plain starter themes. */
const EXAMPLES: [key: string, name: string][] = [
  ["monument", RECIPES.monument!.name],
  ["measured", RECIPES.measured!.name],
  ...TEMPLATE_KEYS.map((t): [string, string] => [t, TEMPLATE_INFO[t].name]),
];

export function generateStaticParams() {
  return EXAMPLES.map(([template]) => ({ template }));
}

export const metadata = {
  title: "Example profile · Corpfolio",
  description: "A portfolio site made with Corpfolio, in several designs. Fill in your profile once and get your own.",
};

export default async function DemoPage({ params }: PageProps<"/demo/[template]">) {
  const { template } = await params;
  if (!EXAMPLES.some(([key]) => key === template)) notFound();
  const looks: Record<string, LookChoice> = {
    monument: { recipe: "monument", version: 0, palette: "navy" },
    measured: { recipe: "measured", version: 2, palette: "survey" },
  };
  const shown =
    template in looks
      ? firstSite(sampleProfile, "ananya", looks[template])
      : { template: template as TemplateKey, data: sampleProfile };
  // The example shows every section, including private work, so each layout has content.
  const profile = visibleProfile(shown.data, "recruiter", { showConfidential: true });

  return (
    // A site's own header, when it stays at the top, stays under this bar.
    <div style={{ "--site-top": "57px" } as CSSProperties}>
      <div className="sticky top-0 z-30 flex h-(--site-top) items-center gap-x-1 border-b border-rule bg-card px-2 py-1.5 text-small sm:gap-x-4 sm:px-4">
        <Link href="/" className="flex h-11 items-center font-bold underline-offset-4 hover:underline max-sm:hidden">
          Corpfolio
        </Link>
        <span className="text-slate max-sm:hidden">Example site in</span>
        <nav aria-label="Designs" className="flex min-w-0 overflow-x-auto">
          {EXAMPLES.map(([t, name]) => (
            <Link
              key={t}
              href={`/demo/${t}`}
              aria-current={t === template ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center px-2 whitespace-nowrap transition-colors sm:px-3",
                t === template ? "bg-ink text-white" : "hover:bg-ink/10",
              )}
            >
              {name}
            </Link>
          ))}
        </nav>
        <Link href="/login" className={cn(buttonVariants(), "ml-auto min-h-11 shrink-0 px-3 sm:px-4")}>
          Make yours
        </Link>
      </div>
      <Site
        theme={shown.template}
        profile={profile}
        username="ananya"
        updatedAt="2026-12-01T00:00:00.000Z"
        links={{ pdf: "/demo/resume.pdf", vcf: "/demo/contact.vcf" }}
        card={await siteCard(profile.data, "ananya", `${siteUrl()}/demo/${template}`)}
      />
    </div>
  );
}
