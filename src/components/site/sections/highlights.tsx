import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { CountUp } from "../count-up";
import { fitWithin, wordUnits } from "../fit-name";
import type { SectionProps } from "../types";
import { display, muted } from "../ui";

/** Figures this wide or wider, like ₹1,20,00,000, get fewer columns so they can still be set large. */
const LONG = 7;

/**
 * stats: each figure set large beside what it measures. inline: the same as plain sentences. counter: the
 * figures larger still, counting up as they scroll into view. All figures share one size, set by the longest.
 */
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
  const counter = layout === "counter";
  const longest = Math.max(...items.map((h) => wordUnits(h.value)));
  // Figures run wider than the ordinary letters --site-glyph is measured from, most of all in condensed faces.
  const units = { "--units": (longest * 1.25).toFixed(1) } as CSSProperties;
  const long = longest >= LONG;
  return (
    <dl
      data-items=""
      style={units}
      className={cn(
        "grid gap-x-10",
        counter ? "gap-y-12" : "gap-y-8",
        counter && !long && "grid-cols-2 gap-x-8",
        // Four sit two by two, then in one row if they are short enough; any other number runs in threes.
        items.length === 4 ? cn("sm:grid-cols-2", !long && "lg:grid-cols-4") : "sm:grid-cols-3",
      )}
    >
      {items.map((h) => (
        <div
          key={h.id}
          className={cn(
            "flex min-w-0 flex-col",
            counter ? "gap-3" : "gap-2 border-t border-(--site-ink) pt-4",
            fitWithin,
          )}
        >
          <dt className={`order-2 text-[1.05rem] leading-snug ${muted}`}>{h.label}</dt>
          <dd
            style={{ "--most": counter ? "5.5rem" : "clamp(2rem,4vw,2.75rem)" } as CSSProperties}
            className={`${display} order-1 text-[length:max(1.25rem,min(var(--most),calc(100cqi/(var(--units)*var(--site-glyph)))))] leading-none tabular-nums`}
          >
            {counter ? <CountUp value={h.value} /> : h.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
