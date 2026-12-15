import { SECTION_LAYOUTS, type TemplateKey } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { SITE_HEADINGS } from "./headings";
import { SECTIONS } from "./registry";
import { SiteFooter } from "./sections/footer";
import { SiteHeader } from "./sections/header";
import { Hero } from "./sections/hero";
import { siteFontClasses } from "./site-fonts";
import { resolveTheme } from "./themes";
import type { SiteContext } from "./types";
import { display, muted } from "./ui";

/**
 * The owner's portfolio site: header, hero, the visible sections in the owner's order, each in its
 * chosen layout, and the footer, all in one theme. Used by the public address, private links, the
 * owner's preview and the example pages.
 */
export function Site({ theme, ...ctx }: SiteContext & { theme: TemplateKey }) {
  const t = resolveTheme(theme, ctx.profile.data.design);
  const layouts = new Map(ctx.profile.data.site.sections.map((s) => [s.key, s.layout as string]));
  return (
    <div
      data-theme={theme}
      style={t.vars}
      className={cn(
        t.fonts,
        siteFontClasses,
        // Owner-typed text can hold long unbroken strings (emails, URLs): wrap them instead of
        // pushing the page sideways on a phone.
        "min-h-screen bg-(--site-bg) font-(family-name:--site-body) text-(length:--site-body-size) [overflow-wrap:anywhere] text-(--site-ink) selection:bg-(--site-ink) selection:text-(--site-bg)",
      )}
    >
      <SiteHeader ctx={ctx} />
      <div className="mx-auto max-w-(--site-max) px-5 sm:px-8">
        {ctx.recipientNote && (
          <p className={`mt-6 rounded-(--site-radius) border border-(--site-rule) px-4 py-3 text-[0.95rem] ${muted}`}>
            {ctx.recipientNote}
          </p>
        )}
        <Hero ctx={ctx} />
        {ctx.profile.sections.map((key) => {
          const Section = SECTIONS[key];
          const layout = layouts.get(key) ?? SECTION_LAYOUTS[key][0];
          return (
            <section
              key={key}
              id={key}
              aria-labelledby={`h-${key}`}
              data-layout={layout}
              className="scroll-mt-6 border-t border-(--site-rule) py-(--site-section-y) sm:py-[calc(var(--site-section-y)*1.5)]"
            >
              <h2
                id={`h-${key}`}
                className={`${display} mb-(--site-heading-gap) text-[clamp(1.6rem,3vw,2.25rem)] leading-tight sm:mb-[calc(var(--site-heading-gap)*1.4)]`}
              >
                {SITE_HEADINGS[key]}
              </h2>
              <Section ctx={ctx} layout={layout} />
            </section>
          );
        })}
      </div>
      <SiteFooter ctx={ctx} />
    </div>
  );
}
