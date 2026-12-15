import { SECTION_LAYOUTS, type TemplateKey } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { SITE_HEADINGS } from "./headings";
import { SECTIONS } from "./registry";
import { SiteFooter } from "./sections/footer";
import { SiteHeader } from "./sections/header";
import { Hero } from "./sections/hero";
import { OwnerStyle } from "./owner-style";
import { siteFontClasses } from "./site-fonts";
import { resolveTheme } from "./themes";
import type { SiteContext } from "./types";
import { display } from "./ui";

/**
 * The owner's portfolio site: header, hero, the visible sections in the owner's order, each in its
 * chosen layout, and the footer, all in one theme. Used by the public address, private links, the
 * owner's preview and the example pages.
 */
export function Site({
  theme,
  ownerCss = null,
  cssOffHref,
  ...rest
}: SiteContext & {
  theme: TemplateKey;
  /** The owner's sanitised CSS, or null when the page should not serve it. */
  ownerCss?: string | null;
  /** Set when the page is viewed with ?css=off: the address of the styled page. */
  cssOffHref?: string;
}) {
  const t = resolveTheme(theme, rest.profile.data.design);
  // The card's hint line takes its colour from the resolved theme, not a variable, so owner CSS can't restyle it.
  const ctx = { ...rest, cardCaption: (t.vars as Record<string, string>)["--site-muted"] };
  const layouts = new Map(ctx.profile.data.site.sections.map((s) => [s.key, s.layout as string]));
  return (
    // Page wrapper: theme variables, every site face and the page background. Owner CSS never reaches it.
    <div data-theme={theme} style={t.vars} className={cn(t.fonts, siteFontClasses, "bg-(--site-bg)")}>
      {ctx.recipientNote && (
        <p className="border-b border-(--site-rule) px-5 py-3 text-center font-(family-name:--site-body) text-[0.95rem] text-(--site-muted)">
          {ctx.recipientNote}
        </p>
      )}
      {cssOffHref && (
        <p className="border-b border-(--site-rule) px-5 py-3 text-center font-(family-name:--site-body) text-[0.95rem] text-(--site-muted)">
          Showing without this owner&apos;s custom styling.{" "}
          <a href={cssOffHref} className="text-(--site-link) underline underline-offset-[0.2em]">
            See the styled page
          </a>
        </p>
      )}
      {/* Shield: contains whatever owner CSS draws, including fixed-position elements, inside the site. */}
      <div className="isolate overflow-x-clip [contain:paint]">
        <div
          data-site-root
          className={cn(
            // Owner-typed text can hold long unbroken strings (emails, URLs): wrap them instead of
            // pushing the page sideways on a phone.
            "min-h-screen bg-(--site-bg) font-(family-name:--site-body) text-(length:--site-body-size) [overflow-wrap:anywhere] text-(--site-ink) selection:bg-(--site-ink) selection:text-(--site-bg)",
          )}
        >
          <SiteHeader ctx={ctx} />
          <div className="mx-auto max-w-(--site-max) px-5 sm:px-8">
            <Hero ctx={ctx} />
            {ctx.profile.sections.map((key) => {
              const Section = SECTIONS[key];
              const layout = layouts.get(key) ?? SECTION_LAYOUTS[key][0];
              return (
                <section
                  key={key}
                  id={key}
                  aria-labelledby={`h-${key}`}
                  data-section={key}
                  data-layout={layout}
                  className="scroll-mt-6 border-t border-(--site-rule) py-(--site-section-y) sm:py-[calc(var(--site-section-y)*1.5)]"
                >
                  <h2
                    id={`h-${key}`}
                    data-part="heading"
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
        {ownerCss && <OwnerStyle css={ownerCss} />}
      </div>
    </div>
  );
}
