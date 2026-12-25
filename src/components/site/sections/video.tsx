import { PlayIcon } from "lucide-react";
import { mediaUrl } from "@/lib/media/url";
import { webUrl } from "@/lib/profile/format";
import type { Video as VideoItem } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { ProjectImage } from "../project-image";
import type { SectionProps } from "../types";
import { display, muted } from "../ui";

const HOSTS: [RegExp, string][] = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)vimeo\.com$/, "Vimeo"],
  [/(^|\.)loom\.com$/, "Loom"],
];

/** Where a video plays, by the name readers know it by. */
export function videoHost(url: string) {
  const host = new URL(url).hostname;
  return HOSTS.find(([test]) => test.test(host))?.[1] ?? host.replace(/^www\./, "");
}

/**
 * wide: one video to a row. grid: two. Each is the owner's cover, or its title on the accent colour, linking to
 * where the video lives: players from other sites bring their own code and tracking, so none load here.
 */
export function Video({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.video.flatMap((v) => {
    const href = webUrl(v.url);
    return href ? [{ v, href }] : [];
  });
  return (
    <ul data-items="" className={cn("grid gap-x-8 gap-y-12", layout === "grid" && "sm:grid-cols-2")}>
      {items.map(({ v, href }) => (
        <li key={v.id} className="min-w-0">
          <a
            href={href}
            rel="noopener noreferrer"
            className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--site-ink)"
          >
            <Cover v={v} large={layout !== "grid"} />
            <span className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              {/* Without a cover the title is already on the panel above. */}
              {v.title && v.imageKey && (
                <span className="text-[1.2rem] leading-snug font-semibold underline-offset-4 group-hover:underline">
                  {v.title}
                </span>
              )}
              <span className={`text-[0.95rem] ${muted}`}>
                Watch on {videoHost(href)}
                {v.length && `, ${v.length}`}
              </span>
            </span>
          </a>
          {v.note && <p className={`mt-1.5 max-w-[65ch] leading-[1.6] ${muted}`}>{v.note}</p>}
        </li>
      ))}
    </ul>
  );
}

function Cover({ v, large }: { v: VideoItem; large: boolean }) {
  const plain = (
    <span
      aria-hidden={v.imageKey ? true : undefined}
      className={cn(
        display,
        "flex size-full items-start bg-(--site-accent) p-[6%] text-(--site-on-accent)",
        large ? "text-[clamp(1.5rem,5vw,4rem)]" : "text-[clamp(1.35rem,2.6vw,2rem)]",
        "leading-[1.05]",
      )}
    >
      <span className="line-clamp-3 max-w-[18ch]">{v.title}</span>
    </span>
  );
  return (
    <span className="site-cover relative block aspect-video overflow-hidden rounded-(--site-radius) bg-(--site-surface)">
      {v.imageKey ? (
        <ProjectImage src={mediaUrl(v.imageKey)} alt="" fallback={plain} sizes="(min-width: 80rem) 80rem, 100vw" />
      ) : (
        plain
      )}
      <span
        aria-hidden
        className={cn(
          "absolute bottom-0 left-0 grid place-items-center bg-black text-white transition-colors group-hover:bg-white group-hover:text-black",
          large ? "size-16 sm:size-20" : "size-14",
        )}
      >
        <PlayIcon className="size-6 fill-current" />
      </span>
    </span>
  );
}
