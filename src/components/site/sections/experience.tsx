import { careerOf, monthOf } from "@/lib/profile/career";
import { dateRange } from "@/lib/profile/views";
import { CareerScale } from "../career-scale";
import type { SectionProps } from "../types";
import { display, muted } from "../ui";

/**
 * timeline: each role with its points. compact: one line per role, for long careers. roles: two across,
 * each under its own line. companies: the company set large, for well-known names. scale: every job on one
 * scale of time, as long as it lasted.
 */
export function Experience({ ctx, layout }: SectionProps) {
  const jobs = ctx.profile.data.experience;
  const points = (e: (typeof jobs)[number]) => e.bullets.filter(Boolean);
  if (layout === "scale") {
    const updated = monthOf(new Date(ctx.updatedAt));
    const career = careerOf(jobs, updated);
    return (
      <CareerScale
        updated={updated}
        rows={jobs.map((e) => ({
          id: e.id,
          role: e.role || e.company,
          where: [e.role && e.company, e.location].filter(Boolean).join(", "),
          dates: dateRange(e.start, e.end),
          points: points(e),
          job: career.find((j) => j.id === e.id) ?? null,
        }))}
      />
    );
  }
  if (layout === "roles") {
    return (
      <ol data-items="" className="grid gap-x-10 gap-y-12 md:grid-cols-2">
        {jobs.map((e) => (
          <li key={e.id} className="flex flex-col gap-1 border-t border-(--site-ink) pt-5">
            <h3 className="text-[1.25rem] leading-snug font-semibold">{e.role || e.company}</h3>
            <p className={`tabular-nums ${muted}`}>
              {[e.role && e.company, dateRange(e.start, e.end), e.location].filter(Boolean).join(", ")}
            </p>
            {points(e).length > 0 && (
              <ul className="mt-3 flex flex-col gap-2 leading-[1.6]">
                {points(e).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    );
  }
  if (layout === "companies") {
    return (
      <ol data-items="" className="border-b border-(--site-rule)">
        {jobs.map((e) => (
          <li
            key={e.id}
            className="grid gap-x-10 gap-y-4 border-t border-(--site-rule) py-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
          >
            <h3 className={`${display} text-[clamp(1.75rem,4.4vw,3.25rem)] leading-[1.02] text-balance`}>
              {e.company || e.role}
            </h3>
            <div className="flex flex-col gap-3">
              <p>
                {e.company && e.role && <span className="font-semibold">{e.role}</span>}
                <span className={`block text-[0.95rem] tabular-nums ${muted}`}>
                  {[dateRange(e.start, e.end), e.location].filter(Boolean).join(", ")}
                </span>
              </p>
              {points(e)[0] && <p className="max-w-[60ch] leading-[1.6]">{points(e)[0]}</p>}
            </div>
          </li>
        ))}
      </ol>
    );
  }
  if (layout === "compact") {
    return (
      <ul data-items="" className="divide-y divide-(--site-rule) border-y border-(--site-rule)">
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
    <ol data-items="" className="flex flex-col gap-12">
      {jobs.map((e) => (
        <li key={e.id} className="grid gap-2 sm:grid-cols-[11rem_1fr] sm:gap-10">
          <p className={`pt-1 text-[0.95rem] tabular-nums ${muted}`}>{dateRange(e.start, e.end)}</p>
          <div>
            <h3 className="text-[1.25rem] leading-snug font-semibold">
              {e.role}
              {e.company && <span className="font-normal">, {e.company}</span>}
            </h3>
            {e.location && <p className={`mt-1 text-[0.95rem] ${muted}`}>{e.location}</p>}
            {points(e).length > 0 && (
              <ul className="mt-4 flex max-w-[65ch] list-disc flex-col gap-2 pl-5 leading-[1.6] marker:text-(--site-muted)">
                {points(e).map((t, i) => (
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
