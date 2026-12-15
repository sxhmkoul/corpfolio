import type { SectionKey } from "@/lib/profile/schema";
import { SITE_HEADINGS } from "../headings";
import type { SiteContext } from "../types";
import { display, SiteButton } from "../ui";

/** Always present: the owner's name, the sections on this page, and the quickest way to reach them. */
export function SiteHeader({ ctx }: { ctx: SiteContext }) {
  const { data, sections } = ctx.profile;
  const b = data.basics;
  const nav = sections.filter((k): k is Exclude<SectionKey, "contact"> => k !== "contact").slice(0, 5);
  const contactHref = sections.includes("contact") ? "#contact" : b.email ? `mailto:${b.email}` : null;
  return (
    <header data-section="header" className="border-b border-(--site-rule)">
      <div className="mx-auto flex max-w-(--site-max) items-center justify-between gap-6 px-5 py-4 sm:px-8">
        <a href="#top" className={`${display} min-w-0 truncate text-[1.15rem]`}>
          {b.name || ctx.username}
        </a>
        <nav aria-label="On this page" className="hidden items-center gap-6 text-[0.95rem] text-(--site-muted) md:flex">
          {nav.map((k) => (
            <a key={k} href={`#${k}`} className="transition-colors hover:text-(--site-ink)">
              {SITE_HEADINGS[k]}
            </a>
          ))}
        </nav>
        {contactHref && (
          <SiteButton href={contactHref} primary className="min-h-10 shrink-0 px-4">
            Get in touch
          </SiteButton>
        )}
      </div>
    </header>
  );
}
