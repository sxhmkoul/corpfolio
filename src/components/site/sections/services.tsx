import type { SectionProps } from "../types";
import { muted, SiteButton } from "../ui";

/** cards: each offer with its price and turnaround. list: the same as rows. Both end with a way to hire. */
export function Services({ ctx, layout }: SectionProps) {
  const { services, basics: b } = ctx.profile.data;
  const hire = b.email
    ? `mailto:${b.email}?subject=${encodeURIComponent(`Working together${b.name ? `, ${b.name}` : ""}`)}`
    : null;
  const terms = (s: (typeof services)[number]) => [s.startingPrice, s.turnaround].filter(Boolean);
  return (
    <div className="flex flex-col gap-10">
      {layout === "list" ? (
        <ul data-items="" className="divide-y divide-(--site-rule) border-y border-(--site-rule)">
          {services.map((s) => (
            <li key={s.id} className="grid gap-2 py-6 sm:grid-cols-[1fr_14rem] sm:gap-10">
              <div>
                <h3 className="text-[1.2rem] font-semibold">{s.name}</h3>
                {s.description && <p className="mt-1 max-w-[60ch] leading-[1.6]">{s.description}</p>}
              </div>
              <p className={`flex flex-col text-[0.98rem] tabular-nums sm:text-right ${muted}`}>
                {terms(s).map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div
          data-items=""
          className="grid gap-px overflow-hidden rounded-(--site-radius) border border-(--site-rule) bg-(--site-rule) sm:grid-cols-2"
        >
          {services.map((s) => (
            <article key={s.id} className="flex flex-col gap-3 bg-(--site-bg) p-6 sm:p-8">
              <h3 className="text-[1.25rem] font-semibold">{s.name}</h3>
              {s.description && <p className="leading-[1.6]">{s.description}</p>}
              {terms(s).length > 0 && (
                <p className={`mt-auto flex flex-wrap gap-x-5 pt-2 text-[0.98rem] tabular-nums ${muted}`}>
                  {terms(s).map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      {hire && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <SiteButton href={hire} primary>
            Hire me
          </SiteButton>
          {b.status === "taking_clients" || b.status === "both" ? (
            <p className={muted}>Taking new clients now.</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
