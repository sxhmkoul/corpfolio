import { PlusIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { figureOf, type Figure } from "@/lib/profile/career";
import type { Project } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { coverFor } from "./artwork";
import { fitStyle } from "./fit-name";
import { ProjectImage } from "./project-image";
import { tileImage } from "./project-media";
import { hasImages, ProjectCover, ProjectMeta, storyOf, Tags, WriteupImages } from "./project-tile";
import type { SiteContext } from "./types";
import { display } from "./ui";

const SURFACES = ["accent", "invert", "tint"] as const;
const HUNDRED = Array.from({ length: 100 }, (_, i) => i);

/** A hundred squares, as many filled as the result says. Opening "The problem" shows how things stood before. */
function Hundred({ before, after }: NonNullable<Figure["share"]>) {
  return (
    <div className="site-hundred">
      {HUNDRED.map((i) => (
        <i
          key={i}
          data-before={i < before ? "" : undefined}
          data-after={i < after ? "" : undefined}
          style={{ "--n": i } as CSSProperties}
        />
      ))}
    </div>
  );
}

/** What stands beside a project: its picture, the figure its result leads with, or both. */
function Panel({ p, place, ctx }: { p: Project; place: number; ctx: SiteContext }) {
  const picture = tileImage(p);
  const figure = figureOf(p.outcome);
  const shape = "aspect-[16/11]";
  const cover = picture || figure ? null : coverFor(ctx, place);
  if (cover) return <ProjectCover p={p} cover={cover} as="p" className={shape} />;
  const words = picture || figure ? [] : [...(p.kind === "repo" ? p.repo.languages : []), ...p.tags].slice(0, 3);
  return (
    <div
      data-part="figure"
      data-surface={SURFACES[place % SURFACES.length]}
      data-pictured={picture ? "" : undefined}
      // The result says the same in words, right beside it.
      aria-hidden={picture ? undefined : true}
      className={cn("site-cover site-figure", shape)}
    >
      {picture && (
        <ProjectImage
          src={picture.src}
          alt={picture.source === "screenshot" ? `Screenshot of ${p.title}` : p.title}
          fallback={null}
          top={picture.source === "screenshot"}
          sizes="(min-width: 48rem) 38rem, 100vw"
        />
      )}
      {!picture && !figure?.share && <div className="site-dots" />}
      {figure && (
        <p aria-hidden className="site-reading">
          <span className={cn(display, "site-reading-figure")} style={fitStyle(figure.text)}>
            {figure.text}
          </span>
          <span className="site-reading-words">{figure.caption}</span>
        </p>
      )}
      {!picture && figure?.share && <Hundred {...figure.share} />}
      {words.length > 0 && (
        <p className={cn(display, "site-reading site-reading-list")}>
          {words.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </p>
      )}
    </div>
  );
}

const STEP: Record<string, string> = { "The problem": "problem", "What I did": "work", Result: "result" };

/**
 * One project a row, on alternating sides. Its story is told in steps that open one at a time, and the panel beside it
 * follows: the figure goes back to where it started, or a picture goes grey, while the problem is open.
 */
export function ProjectSteps({ ctx }: { ctx: SiteContext }) {
  return (
    <div className="flex flex-col gap-16 md:gap-28">
      {ctx.profile.data.projects.map((p, i) => {
        const story = storyOf(p);
        const steps = story.length + (hasImages(p) ? 1 : 0);
        const name = `steps-${p.id}`;
        return (
          <article key={p.id} data-part="tile" className="site-case">
            <Panel p={p} place={i} ctx={ctx} />
            <div className="flex min-w-0 flex-col gap-4">
              <h3 className={cn(display, "text-[clamp(1.75rem,3.5vw,2.9rem)] leading-[1.04] text-balance")}>
                {p.title}
              </h3>
              <ProjectMeta p={p} />
              {steps > 1 ? (
                <div className="site-story">
                  {story.map(([term, text], n) => (
                    <details key={term} name={name} data-step={STEP[term]} open={n === story.length - 1}>
                      <summary>
                        {term}
                        <PlusIcon aria-hidden className="site-plus" />
                      </summary>
                      <p>{text}</p>
                    </details>
                  ))}
                  {hasImages(p) && (
                    <details name={name} data-step="pictures" open={story.length === 0}>
                      <summary>
                        Pictures
                        <PlusIcon aria-hidden className="site-plus" />
                      </summary>
                      <div>
                        <WriteupImages p={p} />
                      </div>
                    </details>
                  )}
                </div>
              ) : (
                (story[0] || (p.kind === "repo" && p.repo.description)) && (
                  <p className="max-w-[60ch] leading-[1.6]">{story[0]?.[1] ?? p.repo.description}</p>
                )
              )}
              <Tags p={p} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
