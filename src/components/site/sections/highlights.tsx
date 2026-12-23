import type { SectionProps } from "../types";
import { display, muted } from "../ui";

/** stats: each figure set large beside what it measures. inline: the same as plain sentences. */
export function Highlights({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.highlights;
  if (layout === "inline") {
    return (
      <ul data-items="" className="flex max-w-[65ch] flex-col gap-3 text-[1.15rem] leading-relaxed">
        {items.map((h) => (
          <li key={h.id}>
            <strong className="font-semibold">{h.value}</strong> {h.label}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <dl data-items="" className="grid gap-x-10 gap-y-8 sm:grid-cols-3">
      {items.map((h) => (
        <div key={h.id} className="flex flex-col gap-2 border-t border-(--site-ink) pt-4">
          <dt className={`order-2 text-[1rem] leading-snug ${muted}`}>{h.label}</dt>
          <dd className={`${display} order-1 text-[clamp(2rem,4vw,2.75rem)] leading-none tabular-nums`}>{h.value}</dd>
        </div>
      ))}
    </dl>
  );
}
