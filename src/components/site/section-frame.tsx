import { mediaUrl } from "@/lib/media/url";
import type { SectionKey, SiteSection } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { Artwork } from "./artwork";
import { fitStyle, fitWithin } from "./fit-name";
import { ProjectImage } from "./project-image";
import { SECTIONS } from "./registry";
import type { SiteContext } from "./types";
import { display } from "./ui";

const HEADING: Record<SiteSection["heading"], string> = {
  above: `${display} mb-(--site-heading-gap) text-[clamp(1.6rem,3vw,2.25rem)] leading-tight sm:mb-[calc(var(--site-heading-gap)*1.4)]`,
  side: `${display} mb-(--site-heading-gap) text-[length:min(clamp(1.6rem,3vw,2.25rem),calc(14rem/(var(--units)*var(--site-glyph))))] leading-tight md:sticky md:top-(--site-aside-top,2rem) md:mb-0 md:self-start`,
  large: `${display} mb-(--site-heading-gap) text-[length:min(clamp(2.75rem,9vw,6.5rem),calc(100cqi/(var(--units)*var(--site-glyph))))] leading-[0.95] text-balance sm:mb-[calc(var(--site-heading-gap)*1.4)]`,
  quiet: `${display} mb-(--site-heading-gap) text-[clamp(1.3rem,2vw,1.5rem)] leading-tight`,
};

/** A background that shows a picture or a sculpture needs one; until then the section stays plain. */
export const surfaceOf = (s: SiteSection, art: SiteContext["art"]) =>
  (s.surface === "image" && !s.image) || (s.surface === "art" && !art) ? "plain" : s.surface;

/**
 * One section of the site: a full-width band with the background, spacing, divider, heading and movement
 * the owner chose for it, around the section's layout.
 */
export function SectionFrame({
  section,
  heading,
  before,
  ctx,
}: {
  section: SiteSection;
  heading: string;
  /** The background of the band above. A change of background already divides, so the thin line steps aside. */
  before: string;
  ctx: SiteContext;
}) {
  const key: SectionKey = section.key;
  const Section = SECTIONS[key];
  const surface = surfaceOf(section, ctx.art);
  return (
    <section
      id={key}
      aria-labelledby={`h-${key}`}
      data-section={key}
      data-layout={section.layout}
      data-surface={surface}
      data-heading={section.heading}
      data-divider={section.divider === "line" && surface !== before ? "none" : section.divider}
      data-width={section.width}
      data-space={section.space}
      data-enter={section.enter}
      className="relative scroll-mt-(--site-anchor-top,1.5rem)"
    >
      {surface === "image" && (
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          <ProjectImage src={mediaUrl(section.image)} alt="" fallback={null} />
          <div className="absolute inset-0 bg-black/70" />
        </div>
      )}
      {surface === "art" && ctx.art && (
        <div aria-hidden className="site-backdrop">
          <Artwork art={ctx.art.key} tone={ctx.art.tones.art} sizes="(min-width: 48rem) 60rem, 130vw" />
        </div>
      )}
      <div
        data-part="frame"
        className="relative mx-auto max-w-[var(--site-frame,var(--site-max))] px-5 sm:pr-8 sm:pl-[var(--site-edge,2rem)]"
      >
        <div
          data-part="body"
          className={cn(
            "py-[calc(var(--site-section-y)*var(--site-space,1))] sm:py-[calc(var(--site-section-y)*1.5*var(--site-space,1))]",
            section.heading === "side" && "md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10 lg:gap-20",
            section.heading === "large" && fitWithin,
          )}
        >
          <h2 id={`h-${key}`} data-part="heading" style={fitStyle(heading)} className={HEADING[section.heading]}>
            {heading}
          </h2>
          <div data-part="content" className="min-w-0">
            <Section ctx={ctx} layout={section.layout} />
          </div>
        </div>
      </div>
    </section>
  );
}
