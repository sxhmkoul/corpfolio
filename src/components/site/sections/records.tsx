import { dateRange } from "@/lib/profile/views";
import type { SectionProps } from "../types";
import { muted } from "../ui";

/** list: one entry per line with its details below. compact: one line each. */
export function Education({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.education;
  return (
    <ul data-items="" className={layout === "compact" ? "flex flex-col gap-2" : "flex flex-col gap-6"}>
      {items.map((e) =>
        layout === "compact" ? (
          <li key={e.id}>
            <span className="font-semibold">{e.degree}</span>
            {e.school && <>, {e.school}</>}
            <span className={`tabular-nums ${muted}`}> {dateRange(e.start, e.end)}</span>
          </li>
        ) : (
          <li key={e.id} className="flex flex-col gap-1">
            <span className="text-[1.15rem] font-semibold">{e.degree || e.school}</span>
            <span className={muted}>
              {[e.degree ? e.school : "", dateRange(e.start, e.end)].filter(Boolean).join(", ")}
            </span>
          </li>
        ),
      )}
    </ul>
  );
}

export function Certifications({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.certifications;
  return (
    <ul data-items="" className={layout === "compact" ? "flex flex-col gap-2" : "flex flex-col gap-6"}>
      {items.map((c) =>
        layout === "compact" ? (
          <li key={c.id}>
            {c.name}
            <span className={muted}>
              {[c.issuer, c.year]
                .filter(Boolean)
                .map((x) => `, ${x}`)
                .join("")}
            </span>
          </li>
        ) : (
          <li key={c.id} className="flex flex-col gap-1">
            <span className="text-[1.15rem] font-semibold">{c.name}</span>
            {(c.issuer || c.year) && <span className={muted}>{[c.issuer, c.year].filter(Boolean).join(", ")}</span>}
          </li>
        ),
      )}
    </ul>
  );
}
