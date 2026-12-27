import type { Testimonial } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import type { SectionProps } from "../types";
import { display, muted } from "../ui";

function Who({ t, className }: { t: Testimonial; className?: string }) {
  const lines = [t.name, [t.role, t.company].filter(Boolean).join(", ")].filter(Boolean);
  return (
    <figcaption className={cn(muted, className)}>
      {lines.map((x, i) => (
        <span key={i} className={i === 0 ? "block font-semibold text-(--site-ink)" : "block"}>
          {x}
        </span>
      ))}
    </figcaption>
  );
}

const Grid = ({ items }: { items: Testimonial[] }) => (
  <div data-items="" className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
    {items.map((t) => (
      <figure key={t.id} className="flex flex-col gap-4 border-t border-(--site-rule) pt-5">
        <blockquote className="leading-[1.6]">&ldquo;{t.quote}&rdquo;</blockquote>
        <Who t={t} className="text-[0.95rem]" />
      </figure>
    ))}
  </div>
);

/** Past this many letters, a quote set across the page would fill the screen. */
const LONG = 220;

/**
 * quotes: one large quote at a time. grid: several side by side. wall: the first across the page, the rest side by
 * side under it.
 */
export function Testimonials({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.testimonials;
  if (layout === "grid") return <Grid items={items} />;
  if (layout === "wall") {
    const [first, ...rest] = items;
    if (!first) return null;
    return (
      <div className="flex flex-col gap-16">
        <figure className="flex flex-col gap-8">
          <blockquote
            className={cn(
              display,
              "leading-[1.12] text-pretty",
              first.quote.length > LONG
                ? "max-w-[42ch] text-[clamp(1.35rem,2.7vw,2.25rem)]"
                : "text-[clamp(1.7rem,4.6vw,3.75rem)]",
            )}
          >
            &ldquo;{first.quote}&rdquo;
          </blockquote>
          <Who t={first} className="text-[1.05rem]" />
        </figure>
        {rest.length > 0 && <Grid items={rest} />}
      </div>
    );
  }
  return (
    <div data-items="" className="flex flex-col gap-14">
      {items.map((t) => (
        <figure key={t.id} className="flex max-w-[48rem] flex-col gap-5">
          <blockquote className={`${display} text-[clamp(1.4rem,2.8vw,2rem)] leading-[1.3] text-pretty`}>
            &ldquo;{t.quote}&rdquo;
          </blockquote>
          <Who t={t} />
        </figure>
      ))}
    </div>
  );
}
