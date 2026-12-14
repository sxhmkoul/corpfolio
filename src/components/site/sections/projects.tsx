import type { SectionProps } from "../types";
import { tileImage } from "../project-media";
import { CaseStudy, ProjectMeta, ProjectPicture, ProjectTile, WriteupImages } from "../project-tile";
import { display } from "../ui";

/** grid: tiles side by side. showcase: one per row with a large picture. stack: full case studies. */
export function Projects({ ctx, layout }: SectionProps) {
  const projects = ctx.profile.data.projects;
  if (layout === "showcase") {
    return (
      <div className="flex flex-col gap-16">
        {projects.map((p) => (
          <article
            key={p.id}
            className={
              tileImage(p)
                ? "grid items-start gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-12"
                : "grid items-start gap-8 border-t border-(--site-ink) pt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-12"
            }
          >
            <ProjectPicture p={p} className="aspect-[16/10]" />
            <div className="flex flex-col gap-4">
              <h3 className={`${display} text-[clamp(1.5rem,3vw,2.1rem)] leading-[1.1]`}>{p.title}</h3>
              <ProjectMeta p={p} />
              <CaseStudy p={p} compact />
            </div>
          </article>
        ))}
      </div>
    );
  }
  if (layout === "stack") {
    return (
      <div className="flex flex-col gap-20">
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
    <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2">
      {projects.map((p) => (
        <ProjectTile key={p.id} p={p} />
      ))}
    </div>
  );
}
