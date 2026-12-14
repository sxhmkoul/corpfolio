import { dateRange } from "@/lib/profile/views";
import type { SectionProps } from "../types";
import { muted } from "../ui";

/** timeline: each role with its points. compact: one line per role, for long careers. */
export function Experience({ ctx, layout }: SectionProps) {
  const jobs = ctx.profile.data.experience;
  if (layout === "compact") {
    return (
      <ul className="divide-y divide-(--site-rule) border-y border-(--site-rule)">
        {jobs.map((e) => (
          <li key={e.id} className="grid gap-1 py-4 sm:grid-cols-[1fr_auto] sm:gap-6">
            <p>
              <span className="font-semibold">{e.role}</span>
              {e.company && <span className={muted}>, {e.company}</span>}
            </p>
            <p className={`text-[0.95rem] tabular-nums ${muted}`}>{dateRange(e.start, e.end)}</p>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ol className="flex flex-col gap-12">
      {jobs.map((e) => (
        <li key={e.id} className="grid gap-2 sm:grid-cols-[11rem_1fr] sm:gap-10">
          <p className={`pt-1 text-[0.95rem] tabular-nums ${muted}`}>{dateRange(e.start, e.end)}</p>
          <div>
            <h3 className="text-[1.25rem] leading-snug font-semibold">
              {e.role}
              {e.company && <span className="font-normal">, {e.company}</span>}
            </h3>
            {e.location && <p className={`mt-1 text-[0.95rem] ${muted}`}>{e.location}</p>}
            {e.bullets.some(Boolean) && (
              <ul className="mt-4 flex max-w-[65ch] list-disc flex-col gap-2 pl-5 leading-[1.6] marker:text-(--site-muted)">
                {e.bullets.filter(Boolean).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
