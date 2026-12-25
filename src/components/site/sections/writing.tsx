import { mediaUrl } from "@/lib/media/url";
import { prettyUrl, safeUrl } from "@/lib/profile/format";
import type { Writing as WritingItem } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { ProjectImage } from "../project-image";
import { evenColumns } from "../rows";
import type { SectionProps } from "../types";
import { display, muted } from "../ui";

const source = (w: WritingItem) => w.source || prettyUrl(w.url).split("/")[0] || "";

/**
 * cards: each link as a preview card, with its captured image when there is one and as a text card
 * otherwise. list: title, where it appeared and a line about it.
 */
export function Writing({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.writing.filter((w) => safeUrl(w.url));
  if (layout === "list") {
    return (
      <ul data-items="" className="divide-y divide-(--site-rule) border-y border-(--site-rule)">
        {items.map((w) => (
          <li key={w.id} className="py-5">
            <a href={safeUrl(w.url)!} rel="noopener noreferrer" className="group flex flex-col gap-1">
              <span className="text-[1.15rem] font-semibold underline-offset-4 group-hover:underline">
                {w.title || prettyUrl(w.url)}
              </span>
              {source(w) && <span className={`text-[0.95rem] ${muted}`}>{source(w)}</span>}
              {w.description && <span className="mt-1 max-w-[65ch] leading-[1.6]">{w.description}</span>}
            </a>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul
      data-items=""
      className={cn("grid gap-x-8 gap-y-10", evenColumns(items.length) === 3 ? "md:grid-cols-3" : "sm:grid-cols-2")}
    >
      {items.map((w) => {
        const text = (
          <>
            {source(w) && <span className={`text-[0.9rem] ${muted}`}>{source(w)}</span>}
            <span
              className={cn(
                "leading-snug underline-offset-4 group-hover:underline",
                w.imageKey ? "text-[1.1rem] font-semibold" : cn(display, "text-[1.35rem]"),
              )}
            >
              {w.title || prettyUrl(w.url)}
            </span>
            {w.description && <span className={`line-clamp-3 leading-[1.55] ${muted}`}>{w.description}</span>}
          </>
        );
        return (
          <li key={w.id} className="flex">
            {w.imageKey ? (
              <a href={safeUrl(w.url)!} rel="noopener noreferrer" className="group flex w-full flex-col gap-3">
                <span className="site-cover block aspect-[1.91/1] overflow-hidden rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface)">
                  <ProjectImage src={mediaUrl(w.imageKey)} alt="" fallback={null} />
                </span>
                {text}
              </a>
            ) : (
              <a
                href={safeUrl(w.url)!}
                rel="noopener noreferrer"
                className="group flex w-full flex-col gap-3 rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface) p-6 transition-colors hover:border-(--site-ink)"
              >
                {text}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
