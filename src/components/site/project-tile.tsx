import type { ReactNode } from "react";
import { prettyUrl, safeUrl } from "@/lib/profile/format";
import { mediaUrl } from "@/lib/media/url";
import type { Project } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { Artwork, type Cover } from "./artwork";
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

/** A cover for work with no picture, like a book's: its title over a sculpture. It carries the project's heading. */
export function ProjectCover({
  p,
  cover,
  as: Title = "h3",
  large = false,
  className,
}: {
  p: Project;
  cover: Cover;
  as?: "h3" | "p";
  large?: boolean;
  className?: string;
}) {
  return (
    <div
      data-part="cover"
      data-surface={cover.surface}
      className={cn("site-cover relative overflow-hidden rounded-(--site-radius)", className)}
    >
      <Artwork
        art={cover.art}
        tone={cover.tone}
        sizes={large ? "(min-width: 48rem) 52rem, 90vw" : "(min-width: 48rem) 26rem, 80vw"}
      />
      <div aria-hidden className="site-scrim" />
      <Title
        className={cn(
          display,
          "relative text-balance",
          large
            ? "max-w-[13ch] p-6 text-[clamp(1.6rem,5vw,4rem)] leading-[0.98] sm:p-10"
            : "line-clamp-4 max-w-[15ch] p-5 text-[clamp(1.35rem,2.2vw,1.75rem)] leading-[1.05] sm:p-6",
        )}
      >
        {p.title}
      </Title>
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

/** The project's picture, or its cover or title panel when it has none, so a row of work never has a gap. */
export function ProjectThumb({
  className,
  cover,
  ...rest
}: Parameters<typeof ProjectPicture>[0] & { cover?: Cover | null }) {
  const { p } = rest;
  if (tileImage(p)) return <ProjectPicture {...rest} className={className} />;
  if (cover) return <ProjectCover p={p} cover={cover} as="p" className={className} />;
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
  const parts: ReactNode[] = [];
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

/** Past this many letters, text shortened to three lines is likely to be cut off. */
const FITS = 180;

type Row = readonly [term: string, text: string];
/** The parts of a case study the owner has written, in the order they happened. */
export const storyOf = (p: Project): Row[] =>
  (
    [
      ["The problem", p.problem],
      ["What I did", p.work],
      ["Result", p.outcome],
    ] as const
  ).filter(([, text]) => text);

export const hasImages = (p: Project) => p.kind === "writeup" && p.images.length > 0;

/** Opens the rest of a project where it stands. It needs no script, so it always works. */
function ReadMore({ p, children }: { p: Project; children?: ReactNode }) {
  const name = <span className="sr-only">: {p.title}</span>;
  return (
    <details className="group/more">
      <summary
        className={cn(link, tap, "w-fit cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden")}
      >
        <span className="group-open/more:hidden">Read the case study{name}</span>
        <span className="hidden group-open/more:inline">Close the case study{name}</span>
      </summary>
      <div className="flex flex-col gap-6 pt-3">{children}</div>
    </details>
  );
}

function Rows({ rows, clamp, className }: { rows: Row[]; clamp?: string; className?: string }) {
  return (
    <dl className={cn("flex max-w-[65ch] flex-col leading-[1.6]", className)}>
      {rows.map(([term, text]) => (
        <div key={term}>
          <dt className="font-semibold">{term}</dt>
          <dd className={clamp}>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Problem, what the owner did and the result: the body of a case study. `compact` shortens long parts to
 * three lines until the reader opens it.
 */
export function CaseStudy({ p, compact = false }: { p: Project; compact?: boolean }) {
  const rows = storyOf(p);
  if (rows.length === 0 && !(compact && hasImages(p))) {
    return p.kind === "repo" && p.repo.description ? (
      <p className="max-w-[65ch] leading-[1.6]">{p.repo.description}</p>
    ) : null;
  }
  if (!compact) return <Rows rows={rows} className="gap-4" />;
  const more = hasImages(p) || rows.some(([, text]) => text.length > FITS);
  return (
    <div className="group/study flex flex-col gap-2">
      <Rows
        rows={rows}
        className="gap-2 group-has-[details[open]]/study:gap-4"
        clamp="line-clamp-3 group-has-[details[open]]/study:line-clamp-none"
      />
      {more && (
        <ReadMore p={p}>
          <WriteupImages p={p} />
        </ReadMore>
      )}
    </div>
  );
}

/** The line that says most about a project, and the rest of its story behind "Read the case study". */
export function ProjectStory({ p, className }: { p: Project; className?: string }) {
  const lead = projectLead(p);
  const rest = storyOf(p).filter(([, text]) => text !== lead);
  const more = rest.length > 0 || hasImages(p) || lead.length > FITS * 2;
  if (!lead && !more) return null;
  return (
    <div className="group/study flex flex-col gap-1">
      {lead && (
        <p className={cn("max-w-[60ch] leading-[1.6] group-has-[details[open]]/study:line-clamp-none", className)}>
          {lead}
        </p>
      )}
      {more && (
        <ReadMore p={p}>
          {rest.length > 0 && <Rows rows={rest} className="gap-4" />}
          <WriteupImages p={p} />
        </ReadMore>
      )}
    </div>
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
const projectLead = (p: Project) => p.outcome || p.problem || (p.kind === "repo" ? p.repo.description : "");

/**
 * One project in the grid layout: picture, title, meta and the short version of its story. Work with
 * no picture (private write-ups, repositories) is one text tile, so its title is not shown twice. `wide` is for
 * a tile with a row to itself: the picture and the words stand side by side.
 */
export function ProjectTile({ p, wide = false, cover }: { p: Project; wide?: boolean; cover?: Cover | null }) {
  const pictured = tileImage(p) !== null;
  const hasPicture = pictured || Boolean(cover);
  const body = (
    <div className="flex flex-col gap-2">
      {(pictured || !cover) && (
        <h3
          className={cn(
            pictured ? "text-[1.3rem] font-semibold" : cn(display, "text-[clamp(1.4rem,2.6vw,1.75rem)]"),
            "leading-snug",
          )}
        >
          {p.title}
        </h3>
      )}
      <ProjectMeta p={p} />
      <ProjectStory p={p} className="line-clamp-4" />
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
          ? "grid items-end gap-4 has-[details[open]]:items-start sm:col-span-full sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] sm:gap-10"
          : "flex flex-col gap-4"
      }
    >
      {pictured || !cover ? (
        <ProjectPicture p={p} className="aspect-[16/10]" />
      ) : (
        <ProjectCover p={p} cover={cover} large={wide} className="aspect-[16/10]" />
      )}
      {body}
    </article>
  );
}
