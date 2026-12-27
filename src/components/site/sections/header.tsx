import type { HeaderLayout } from "@/lib/profile/site-options";
import { contactHref } from "../contacts";
import { sectionHeading } from "../headings";
import { SiteMenu } from "../site-menu";
import { SiteTrail } from "../site-trail";
import type { SiteContext } from "../types";
import { cn } from "@/lib/utils";
import { display, frame, SiteButton } from "../ui";
import { drawn } from "./hero";

/**
 * Always present: the owner's name, the sections on this page, and the quickest way to reach them.
 * bar: one line, with a menu on phones. band: the same on a solid, inverted band. index: every section in its
 * own ruled cell. over: the bar without its line, lying over the introduction when that has a sculpture behind it.
 * follow: stays at the top, marks the section being read, and fills its lower edge as the page goes by.
 */
export function SiteHeader({ ctx, layout }: { ctx: SiteContext; layout: HeaderLayout }) {
  const { data, sections } = ctx.profile;
  const nav = sections.filter((k) => k !== "contact").slice(0, 5);
  const contact = contactHref(ctx);
  const name = (
    <a href="#top" className={`${display} site-line min-w-0 truncate py-2 text-[1.15rem]`}>
      {data.basics.name || ctx.username}
    </a>
  );
  const menu = layout !== "index" && nav.length > 0;
  const touch = contact && (
    <SiteButton href={contact} primary className={cn("shrink-0 px-4", menu && "max-md:hidden")}>
      Get in touch
    </SiteButton>
  );

  if (layout === "index") {
    return (
      <header data-section="header" data-layout={layout} className="border-b border-(--site-ink)">
        <div className={`${frame} flex items-center justify-between gap-6 py-4`}>
          {name}
          {touch}
        </div>
        {nav.length > 0 && (
          <nav aria-label="On this page" className="overflow-x-auto border-t border-(--site-rule)">
            <ul className="mx-auto flex max-w-(--site-max) divide-x divide-(--site-rule) sm:px-8">
              {nav.map((k) => (
                <li key={k} className="flex-1">
                  <a
                    href={`#${k}`}
                    className="flex min-h-11 items-center px-5 text-[0.95rem] whitespace-nowrap transition-colors hover:bg-(--site-ink) hover:text-(--site-bg) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--site-ink)"
                  >
                    {sectionHeading(data, k)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
    );
  }
  if (layout === "follow") {
    return (
      <header data-section="header" data-layout={layout}>
        <div className={`${frame} flex h-full items-center justify-between gap-6`}>
          {name}
          {nav.length > 0 && <SiteTrail items={nav.map((k) => ({ id: k, label: sectionHeading(data, k) }))} />}
          {touch}
          {menu && (
            <SiteMenu
              items={sections.map((k) => ({ href: `#${k}`, label: sectionHeading(data, k) }))}
              contact={contact}
            />
          )}
        </div>
        <div aria-hidden className="site-progress" />
      </header>
    );
  }
  const above = layout === "over" && drawn(ctx) === "stage";
  return (
    <header
      data-section="header"
      data-layout={layout}
      data-surface={layout === "band" ? "invert" : above ? data.site.hero.surface : "plain"}
      className={cn(
        "relative z-10",
        layout === "bar" && "border-b border-(--site-rule)",
        above && "absolute inset-x-0 top-0 bg-transparent",
      )}
    >
      <div className={`${frame} flex items-center justify-between gap-6 py-4`}>
        {name}
        <nav aria-label="On this page" className="hidden items-center gap-6 text-[0.95rem] text-(--site-muted) md:flex">
          {nav.map((k) => (
            <a key={k} href={`#${k}`} className="site-line py-2.5 transition-colors hover:text-(--site-ink)">
              {sectionHeading(data, k)}
            </a>
          ))}
        </nav>
        {touch}
        {menu && (
          <SiteMenu
            items={sections.map((k) => ({ href: `#${k}`, label: sectionHeading(data, k) }))}
            contact={contact}
          />
        )}
      </div>
    </header>
  );
}
