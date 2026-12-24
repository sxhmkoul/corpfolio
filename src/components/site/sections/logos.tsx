import type { ReactNode } from "react";
import { mediaUrl } from "@/lib/media/url";
import { webUrl } from "@/lib/profile/format";
import type { Logo } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import type { SectionProps } from "../types";
import { display } from "../ui";

/**
 * tiles: each logo on white, whatever the site's colours, since most logos are drawn for white. row: logos
 * straight on the background. names: no logos, just the names set large. A company without a logo shows its name.
 */
export function Logos({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.logos.filter((l) => l.name || (l.imageKey && layout !== "names"));
  if (layout === "names") {
    return (
      <ul
        data-items=""
        className={`${display} flex flex-wrap gap-x-[1em] gap-y-[0.35em] text-[clamp(1.5rem,3.6vw,2.75rem)] leading-[1.1]`}
      >
        {items.map((l) => (
          <li key={l.id} className="min-w-0 break-words">
            <Linked l={l}>{l.name}</Linked>
          </li>
        ))}
      </ul>
    );
  }
  if (layout === "row") {
    return (
      <ul data-items="" className="flex flex-wrap items-center gap-x-12 gap-y-8 sm:gap-x-16">
        {items.map((l) => (
          <li key={l.id} className="min-w-0">
            <Linked l={l}>
              <Mark l={l} className="h-10 max-w-40 sm:h-12 sm:max-w-48" />
            </Linked>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul data-items="" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {items.map((l) => (
        <li key={l.id} className="min-w-0">
          <Linked
            l={l}
            className="grid aspect-[3/2] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center rounded-(--site-radius) border border-(--site-rule) bg-white p-5 text-center text-[#111] sm:p-7"
          >
            <Mark l={l} className="max-h-full max-w-full" />
          </Linked>
        </li>
      ))}
    </ul>
  );
}

function Mark({ l, className }: { l: Logo; className: string }) {
  if (!l.imageKey)
    return <span className={`${display} max-w-full text-[1.25rem] leading-tight break-words`}>{l.name}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- stored image, served as it is
    <img
      src={mediaUrl(l.imageKey)}
      alt={l.name || "Company logo"}
      loading="lazy"
      decoding="async"
      className={cn("w-auto object-contain", className)}
    />
  );
}

function Linked({ l, className, children }: { l: Logo; className?: string; children: ReactNode }) {
  const href = webUrl(l.url);
  if (!href) return <span className={cn("block", className)}>{children}</span>;
  return (
    <a
      href={href}
      rel="noopener noreferrer"
      className={cn(
        "block underline-offset-[0.15em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--site-ink)",
        className,
      )}
    >
      {children}
    </a>
  );
}
