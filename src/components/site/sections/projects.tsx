import type { SectionProps } from "../types";
import { coverFor } from "../artwork";
import { tileImage } from "../project-media";
import {
  CaseStudy,
  ProjectStory,
  ProjectCover,
  ProjectMeta,
  ProjectPicture,
  ProjectThumb,
  ProjectTile,
  Tags,
  WriteupImages,
} from "../project-tile";
import { ProjectSteps } from "../project-steps";
import { evenColumns } from "../rows";
import { cn } from "@/lib/utils";
import { display } from "../ui";

/**
 * grid: tiles side by side. showcase: one per row with a large picture. stack: full case studies.
 * feature: the first project large, the rest three across. index: titles as a ruled list. rail: one row,
 * scrolled sideways. steps: one a row, its story opening step by step beside its picture or its figure.
 */
export function Projects({ ctx, layout }: SectionProps) {
  const projects = ctx.profile.data.projects;
  if (layout === "feature") {
    const [lead, ...rest] = projects;
    if (!lead) return null;
    const columns = evenColumns(rest.length);
    const cover = tileImage(lead) ? null : coverFor(ctx, 0);
    return (
      <div className="flex flex-col gap-16">
        <article data-part="tile" className="flex flex-col gap-6">
          {cover ? (
            <ProjectCover p={lead} cover={cover} large className="aspect-[4/3] sm:aspect-[16/9]" />
          ) : (
            <ProjectPicture p={lead} sizes="(min-width: 80rem) 80rem, 100vw" className="aspect-[16/9]" />
          )}
          <div className="grid gap-4 md:grid-cols-2 md:gap-12">
            <div className="flex flex-col gap-3">
              {!cover && (
                <h3 className={`${display} text-[clamp(1.9rem,4.4vw,3.25rem)] leading-[1.02] text-balance`}>
                  {lead.title}
                </h3>
              )}
              <ProjectMeta p={lead} />
              <Tags p={lead} />
            </div>
            <CaseStudy p={lead} compact />
          </div>
        </article>
        {rest.length > 0 && (
          <div
            data-items=""
            className={cn(
              "grid gap-x-8 gap-y-12 has-[details[open]]:items-start",
              columns === 3 ? "md:grid-cols-3" : "sm:grid-cols-2",
            )}
          >
            {rest.map((p, i) => (
              <ProjectTile
                key={p.id}
                p={p}
                cover={coverFor(ctx, i + 1)}
                wide={columns === 2 && rest.length % 2 === 1 && i === rest.length - 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
  if (layout === "steps") return <ProjectSteps ctx={ctx} />;
  if (layout === "index") {
    return (
      <ul data-items="" className="border-b border-(--site-ink)">
        {projects.map((p) => (
          <li
            key={p.id}
            data-part="tile"
            className="grid gap-x-10 gap-y-3 border-t border-(--site-ink) py-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
          >
            <div className="flex flex-col gap-2">
              <h3 className={`${display} text-[clamp(1.6rem,3.6vw,2.75rem)] leading-[1.04] text-balance`}>{p.title}</h3>
              <ProjectMeta p={p} />
            </div>
            <div className="flex flex-col gap-3 md:pt-2">
              <ProjectStory p={p} />
              <Tags p={p} />
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (layout === "rail") {
    return (
      <ul
        data-items=""
        tabIndex={0}
        aria-label="Projects, in a row that scrolls sideways"
        className="flex snap-x snap-proximity gap-6 overflow-x-auto pb-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--site-ink)"
      >
        {projects.map((p, i) => (
          <li
            key={p.id}
            data-part="tile"
            className="flex w-[min(80vw,26rem)] shrink-0 snap-start [scroll-margin-inline:0.25rem] flex-col gap-4"
          >
            <ProjectThumb p={p} cover={coverFor(ctx, i)} className="aspect-[4/3]" />
            <div className="flex flex-col gap-2">
              <h3 className="text-[1.3rem] leading-snug font-semibold">{p.title}</h3>
              <ProjectMeta p={p} />
              <ProjectStory p={p} className="line-clamp-4" />
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (layout === "showcase") {
    return (
      <div data-items="" className="flex flex-col gap-16">
        {projects.map((p, i) => {
          const cover = tileImage(p) ? null : coverFor(ctx, i);
          return (
            <article
              key={p.id}
              className={
                tileImage(p) || cover
                  ? "grid items-start gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-12"
                  : "grid items-start gap-8 border-t border-(--site-ink) pt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-12"
              }
            >
              {cover ? (
                <ProjectCover p={p} cover={cover} large className="aspect-[16/10]" />
              ) : (
                <ProjectPicture p={p} className="aspect-[16/10]" />
              )}
              <div className="flex flex-col gap-4">
                {!cover && <h3 className={`${display} text-[clamp(1.5rem,3vw,2.1rem)] leading-[1.1]`}>{p.title}</h3>}
                <ProjectMeta p={p} />
                <CaseStudy p={p} compact />
              </div>
            </article>
          );
        })}
      </div>
    );
  }
  if (layout === "stack") {
    return (
      <div data-items="" className="flex flex-col gap-20">
        {projects.map((p) => (
          <article key={p.id} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h3 className={`${display} text-[clamp(1.6rem,3.4vw,2.4rem)] leading-[1.08]`}>{p.title}</h3>
              <ProjectMeta p={p} />
            </div>
            <CaseStudy p={p} />
            <ProjectPicture p={p} className="aspect-[16/9] max-w-4xl" />
            <WriteupImages p={p} />
          </article>
        ))}
      </div>
    );
  }
  return (
    <div data-items="" className="grid gap-x-10 gap-y-14 has-[details[open]]:items-start sm:grid-cols-2">
      {projects.map((p, i) => (
        // An odd one out takes the whole last row instead of leaving a hole beside it.
        <ProjectTile
          key={p.id}
          p={p}
          cover={coverFor(ctx, i)}
          wide={projects.length % 2 === 1 && i === projects.length - 1}
        />
      ))}
    </div>
  );
}
