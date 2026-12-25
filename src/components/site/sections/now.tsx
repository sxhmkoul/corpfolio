import { webUrl } from "@/lib/profile/format";
import type { NowItem } from "@/lib/profile/schema";
import type { SectionProps } from "../types";
import { display, link, muted } from "../ui";

/** statement: what the owner is on, set large. list: ruled rows, with when each began. */
export function Now({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.now.filter((n) => n.title);
  if (layout === "list") {
    return (
      <ul data-items="" className="divide-y divide-(--site-rule) border-y border-(--site-rule)">
        {items.map((n) => (
          <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-5">
            <div className="max-w-[65ch] min-w-0">
              <p className="text-[1.15rem] leading-snug font-semibold">
                <Title n={n} />
              </p>
              {n.note && <p className={`mt-1 leading-[1.6] ${muted}`}>{n.note}</p>}
            </div>
            {n.since && <p className={`text-[0.95rem] ${muted}`}>Since {n.since}</p>}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul data-items="" className="flex flex-col gap-12">
      {items.map((n) => (
        <li key={n.id}>
          <p className={`${display} max-w-[24ch] text-[clamp(1.75rem,4.2vw,3.25rem)] leading-[1.1] text-balance`}>
            <Title n={n} />
          </p>
          {n.note && <p className="mt-4 max-w-[60ch] text-[1.1rem] leading-[1.6]">{n.note}</p>}
          {n.since && <p className={`mt-3 text-[0.95rem] ${muted}`}>Since {n.since}</p>}
        </li>
      ))}
    </ul>
  );
}

function Title({ n }: { n: NowItem }) {
  const href = webUrl(n.url);
  return href ? (
    <a href={href} rel="noopener noreferrer" className={link}>
      {n.title}
    </a>
  ) : (
    n.title
  );
}
