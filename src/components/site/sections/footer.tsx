import Link from "next/link";
import { formatDate } from "@/lib/profile/format";
import type { FooterLayout } from "@/lib/profile/site-options";
import { contactLinks } from "../contacts";
import { FitName, fitWithin } from "../fit-name";
import { sectionHeading } from "../headings";
import type { SiteContext } from "../types";
import { cn } from "@/lib/utils";
import { frame, link, muted, tap } from "../ui";

/**
 * Always present: when the page was last updated, and where it was made. line: only that. signoff: the
 * owner's name set large above it. band: contact and section links on a solid, inverted band.
 */
export function SiteFooter({ ctx, layout }: { ctx: SiteContext; layout: FooterLayout }) {
  const { data, sections } = ctx.profile;
  const made = (
    <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[0.9rem] ${muted}`}>
      <p>Last updated {formatDate(ctx.updatedAt)}</p>
      <p>
        Made with{" "}
        <Link href="/" className={cn(tap, "underline underline-offset-4 hover:text-(--site-ink) hover:decoration-2")}>
          Corpfolio
        </Link>
      </p>
    </div>
  );
  const contacts = contactLinks(ctx);

  if (layout === "signoff") {
    return (
      <footer data-section="footer" data-layout={layout} className="border-t border-(--site-ink)">
        <div className={`${frame} flex flex-col gap-10 pt-12 pb-8`}>
          <div className={fitWithin}>
            <FitName as="p" name={data.basics.name || ctx.username} max="11rem" className="leading-[0.95]" />
          </div>
          {made}
        </div>
      </footer>
    );
  }
  if (layout === "band") {
    return (
      <footer data-section="footer" data-layout={layout} data-surface="invert">
        <div className={`${frame} flex flex-col gap-12 py-12`}>
          <div className="grid gap-10 sm:grid-cols-2">
            {contacts.length > 0 && (
              <ul aria-label="Contact" className="flex flex-col text-[1.05rem]">
                {contacts.map((c) => (
                  <li key={c.href}>
                    <a className={cn(link, tap)} href={c.href} rel={c.rel}>
                      {c.text}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <nav aria-label="Sections" className="sm:justify-self-end">
              <ul className="flex flex-col">
                {sections.map((k) => (
                  <li key={k}>
                    <a className={cn(link, tap)} href={`#${k}`}>
                      {sectionHeading(data, k)}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          {made}
        </div>
      </footer>
    );
  }
  return (
    <footer data-section="footer" data-layout={layout} className="border-t border-(--site-rule)">
      <div className={`${frame} py-8`}>{made}</div>
    </footer>
  );
}
