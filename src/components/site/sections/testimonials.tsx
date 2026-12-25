import type { SectionProps } from "../types";
import { display, muted } from "../ui";

/** quotes: one large quote at a time. grid: several side by side. */
export function Testimonials({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.testimonials;
  const who = (t: (typeof items)[number]) => [t.name, [t.role, t.company].filter(Boolean).join(", ")].filter(Boolean);
  if (layout === "grid") {
    return (
      <div data-items="" className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
        {items.map((t) => (
          <figure key={t.id} className="flex flex-col gap-4 border-t border-(--site-rule) pt-5">
            <blockquote className="leading-[1.6]">&ldquo;{t.quote}&rdquo;</blockquote>
            <figcaption className={`text-[0.95rem] ${muted}`}>
              {who(t).map((x, i) => (
                <span key={i} className={i === 0 ? "block font-semibold text-(--site-ink)" : "block"}>
                  {x}
                </span>
              ))}
            </figcaption>
          </figure>
        ))}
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
          <figcaption className={muted}>
            {who(t).map((x, i) => (
              <span key={i} className={i === 0 ? "block font-semibold text-(--site-ink)" : "block"}>
                {x}
              </span>
            ))}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
