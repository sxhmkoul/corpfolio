import { prettyUrl, safeUrl } from "@/lib/profile/format";
import { mediaUrl } from "@/lib/media/url";
import type { Project } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { ProjectImage } from "./project-image";
import { tileImage } from "./project-media";
import { display, link, muted, Tag, tap } from "./ui";

/** Where a project lives, when it is somewhere a reader can go. */
const projectHref = (p: Project) => (p.kind === "writeup" ? null : safeUrl(p.link));

/** The title panel: what a tile shows when it has no image, or its image fails to load. */
function TitlePanel({ p }: { p: Project }) {
  return (
    <div className="flex h-full flex-col justify-between gap-4 bg-(--site-surface) p-6">
      <p className={cn(display, "line-clamp-3 text-[clamp(1.4rem,3vw,2rem)] leading-[1.1]")}>{p.title}</p>
      {p.kind === "repo" && (p.repo.description || p.repo.languages.length > 0) && (
        <div className="flex flex-col gap-3">
          {p.repo.description && (
            <p className={cn("line-clamp-3 text-[0.98rem] leading-snug", muted)}>{p.repo.description}</p>
          )}
          {p.repo.languages.length > 0 && (
            <p className="flex flex-wrap gap-1.5">
              {p.repo.languages.slice(0, 3).map((l) => (
                <Tag key={l}>{l}</Tag>
              ))}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** The project's picture, framed, falling back to the title panel if it fails to load. Null with no picture. */
export function ProjectPicture({
  p,
  className,
  linked = true,
  sizes,
}: {
  p: Project;
  className?: string;
  /** False where the picture already sits inside a link. */
  linked?: boolean;
  sizes?: string;
}) {
  const img = tileImage(p);
  if (!img) return null;
  const frame = cn(
    "site-cover block overflow-hidden rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface)",
    className,
  );
  const picture = (
    <ProjectImage
      src={img.src}
      alt={img.source === "screenshot" ? `Screenshot of ${p.title}` : p.title}
      fallback={<TitlePanel p={p} />}
      top={img.source === "screenshot"}
      sizes={sizes}
    />
  );
  const href = linked ? projectHref(p) : null;
  // The same address is a link under the title, so the keyboard doesn't stop at it twice.
  return href ? (
    <a href={href} rel="noopener noreferrer" tabIndex={-1} className={frame}>
      {picture}
    </a>
  ) : (
    <div className={frame}>{picture}</div>
  );
}

/** The project's picture, or its title panel when it has none, so a row of work never has a gap. */
export function ProjectThumb({ className, ...rest }: Parameters<typeof ProjectPicture>[0]) {
  const { p } = rest;
  if (tileImage(p)) return <ProjectPicture {...rest} className={className} />;
  return (
    <div className={cn("overflow-hidden rounded-(--site-radius) border border-(--site-rule)", className)}>
      <TitlePanel p={p} />
    </div>
  );
}

/** Tags under a project. */
export function Tags({ p }: { p: Project }) {
  if (p.tags.length === 0) return null;
  return (
    <p className="flex flex-wrap gap-1.5">
      {p.tags.map((t) => (
        <Tag key={t}>{t}</Tag>
      ))}
    </p>
  );
}

/** Languages of a repository. */
function Languages({ p }: { p: Project }) {
  if (p.kind !== "repo" || p.repo.languages.length === 0) return null;
  return (
    <p className="flex flex-wrap gap-1.5">
      {p.repo.languages.slice(0, 3).map((l) => (
        <Tag key={l}>{l}</Tag>
      ))}
    </p>
  );
}

/** The line under a title: where the work lives, or that it is private. */
export function ProjectMeta({ p }: { p: Project }) {
  const href = projectHref(p);
  const parts: React.ReactNode[] = [];
  if (p.role) parts.push(<span key="role">{p.role}</span>);
  if (p.kind === "writeup" && p.confidential) parts.push(<span key="private">Private work, shared with you</span>);
  if (href)
    parts.push(
      <a key="link" className={cn(link, tap)} href={href} rel="noopener noreferrer">
        {p.kind === "repo" ? `View on GitHub` : prettyUrl(p.link)}
      </a>,
    );
  if (parts.length === 0) return null;
  return <p className={cn("flex flex-wrap items-center gap-x-4 text-[0.95rem]", muted)}>{parts}</p>;
}

/** Problem, what the owner did and the result: the body of a case study. */
export function CaseStudy({ p, compact = false }: { p: Project; compact?: boolean }) {
  const rows = [
    ["The problem", p.problem],
    ["What I did", p.work],
    ["Result", p.outcome],
  ].filter(([, t]) => t);
  if (rows.length === 0) {
    return p.kind === "repo" && p.repo.description ? (
      <p className="max-w-[65ch] leading-[1.6]">{p.repo.description}</p>
    ) : null;
  }
  return (
    <dl className={cn("flex max-w-[65ch] flex-col leading-[1.6]", compact ? "gap-2" : "gap-4")}>
      {rows.map(([term, text]) => (
        <div key={term}>
          <dt className="font-semibold">{term}</dt>
          <dd className={cn(compact && "line-clamp-3")}>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Extra images of a write-up. */
export function WriteupImages({ p }: { p: Project }) {
  if (p.kind !== "writeup" || p.images.length === 0) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {p.images.map((key) => (
        <div
          key={key}
          className="site-cover aspect-[4/3] overflow-hidden rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface)"
        >
          <ProjectImage src={mediaUrl(key)} alt={`From ${p.title}`} fallback={null} />
        </div>
      ))}
    </div>
  );
}

/** The one line that says most about a project: its result, else the problem it solved. */
export const projectLead = (p: Project) => p.outcome || p.problem || (p.kind === "repo" ? p.repo.description : "");

/**
 * One project in the grid layout: picture, title, meta and the short version of its story. Work with
 * no picture (private write-ups, repositories) is one text tile, so its title is not shown twice. `wide` is for
 * a tile with a row to itself: the picture and the words stand side by side.
 */
export function ProjectTile({ p, wide = false }: { p: Project; wide?: boolean }) {
  const lead = projectLead(p);
  const hasPicture = tileImage(p) !== null;
  const body = (
    <div className="flex flex-col gap-2">
      <h3
        className={cn(
          hasPicture ? "text-[1.3rem] font-semibold" : cn(display, "text-[clamp(1.4rem,2.6vw,1.75rem)]"),
          "leading-snug",
        )}
      >
        {p.title}
      </h3>
      <ProjectMeta p={p} />
      {lead && <p className="line-clamp-4 max-w-[60ch] leading-[1.6]">{lead}</p>}
      <div className="mt-1 flex flex-col gap-2">
        <Languages p={p} />
        <Tags p={p} />
      </div>
    </div>
  );
  if (!hasPicture) {
    return (
      <article
        data-part="tile"
        className={cn(
          wide && "sm:col-span-full",
          "flex min-h-56 flex-col justify-between gap-6 rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface) p-6 sm:p-8",
        )}
      >
        {body}
      </article>
    );
  }
  return (
    <article
      data-part="tile"
      className={
        wide
          ? "grid items-end gap-4 sm:col-span-full sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] sm:gap-10"
          : "flex flex-col gap-4"
      }
    >
      <ProjectPicture p={p} className="aspect-[16/10]" />
      {body}
    </article>
  );
}
