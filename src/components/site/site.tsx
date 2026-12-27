import type { SitePart } from "@/lib/profile/library";
import { SECTION_LABELS, type SectionKey, type TemplateKey } from "@/lib/profile/schema";
import { Fragment } from "react";
import { SkipLink } from "@/components/skip-link";
import { cn } from "@/lib/utils";
import { sectionHeading } from "./headings";
import { SectionFrame, surfaceOf } from "./section-frame";
import { SiteFooter } from "./sections/footer";
import { SiteHeader } from "./sections/header";
import { Hero } from "./sections/hero";
import { OwnerStyle } from "./owner-style";
import { siteFontClasses } from "./site-fonts";
import { SiteMotion } from "./site-motion";
import { mutedVar, resolveTheme, tonesOf } from "./themes";
import type { SiteContext } from "./types";

/**
 * The owner's portfolio site: header, hero, the visible sections in the owner's order, each in its
 * chosen layout and design, and the footer, all in one theme. Used by the public address, private links, the
 * owner's preview and the example pages.
 */
export function Site({
  theme,
  ownerCss = null,
  cssOffHref,
  only,
  samples,
  still = false,
  ...rest
}: Omit<SiteContext, "art" | "cardCaption"> & {
  theme: TemplateKey;
  /** The owner's sanitised CSS, or null when the page should not serve it. */
  ownerCss?: string | null;
  /** Set when the page is viewed with ?css=off: the address of the styled page. */
  cssOffHref?: string;
  /** Draws one part of the page by itself, for the library. The header keeps the introduction under it. */
  only?: SitePart;
  /** Sections holding sample content, in the editor's preview only. A note above each one says so. */
  samples?: readonly SectionKey[];
  /** The introduction doesn't play as the page opens. For the editor's preview, which reloads at every save. */
  still?: boolean;
}) {
  const t = resolveTheme(theme, rest.profile.data.design);
  const vars = t.vars as Record<string, string>;
  const { site } = rest.profile.data;
  const art = site.art === "none" ? null : { key: site.art, tones: tonesOf(vars) };
  // The card's hint line takes its colour from the resolved theme, not a variable, so owner CSS can't restyle it.
  const on = (surface: string): SiteContext => ({
    ...rest,
    art,
    cardCaption: vars[mutedVar(surface)],
  });
  const ctx = on("plain");
  const shows = (part: SitePart) => !only || only === part;
  const sections = rest.profile.sections.flatMap(
    (key) => (shows(key) && site.sections.find((s) => s.key === key)) || [],
  );
  return (
    // Page wrapper: theme variables, every site face and the page background. Owner CSS never reaches it.
    <div
      data-theme={theme}
      data-own-css={ownerCss ? "" : undefined}
      style={t.vars}
      className={cn(t.fonts, siteFontClasses, "relative bg-(--site-bg)")}
    >
      <SkipLink />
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
          data-still={still ? "" : undefined}
          className={cn(
            // Owner-typed text can hold long unbroken strings (emails, URLs): wrap them instead of
            // pushing the page sideways on a phone.
            only === "footer" && "flex flex-col justify-end",
            "min-h-screen bg-(--site-bg) font-(family-name:--site-body) text-(length:--site-body-size) [overflow-wrap:anywhere] text-(--site-ink) selection:bg-(--site-ink) selection:text-(--site-bg)",
          )}
        >
          {shows("header") && <SiteHeader ctx={ctx} layout={site.header.layout} />}
          <main id="content" tabIndex={-1} className="outline-none">
            {(shows("hero") || only === "header") && <Hero ctx={on(site.hero.surface)} />}
            {sections.map((section, i) => (
              <Fragment key={section.key}>
                {samples?.includes(section.key) && (
                  <p
                    data-sample-note
                    className="border-y border-(--site-ink) bg-(--site-bg) px-5 py-3 text-center text-[0.95rem]"
                  >
                    Sample content. Only you see this, until you fill in {SECTION_LABELS[section.key]}.
                  </p>
                )}
                <SectionFrame
                  section={section}
                  heading={sectionHeading(rest.profile.data, section.key)}
                  before={i === 0 ? site.hero.surface : surfaceOf(sections[i - 1]!, art)}
                  ctx={on(surfaceOf(section, art))}
                />
              </Fragment>
            ))}
          </main>
          {shows("footer") && <SiteFooter ctx={ctx} layout={site.footer.layout} />}
          {sections.some((s) => s.enter !== "none") && <SiteMotion />}
        </div>
        {ownerCss && <OwnerStyle css={ownerCss} />}
      </div>
    </div>
  );
}
