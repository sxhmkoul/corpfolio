import { mediaUrl, srcSetOf } from "@/lib/media/url";
import type { Comparison } from "@/lib/profile/schema";
import { CompareSlider } from "../compare-slider";
import { shapeOf } from "../picture-shape";
import type { SectionProps } from "../types";
import { muted } from "../ui";

/** slider: both pictures in one frame, with a line to drag between them. side: the two next to each other. */
export function Compare({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.compare.filter((c) => c.beforeKey && c.afterKey);
  return (
    <div data-items="" className="flex flex-col gap-14">
      {items.map((c) => (
        <article key={c.id}>
          {layout === "side" ? <Pair c={c} /> : <Slider c={c} />}
          {(c.title || c.note) && (
            <div className="mt-5 max-w-[65ch]">
              {c.title && <h3 className="text-[1.25rem] leading-snug font-semibold">{c.title}</h3>}
              {c.note && <p className={`mt-1.5 leading-[1.6] ${muted}`}>{c.note}</p>}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

const labels = (c: Comparison) => ({ before: c.beforeLabel || "Before", after: c.afterLabel || "After" });

function Slider({ c }: { c: Comparison }) {
  return (
    <CompareSlider
      before={mediaUrl(c.beforeKey)}
      after={mediaUrl(c.afterKey)}
      labels={labels(c)}
      title={c.title}
      shape={shapeOf(c, 16 / 10)}
    />
  );
}

function Pair({ c }: { c: Comparison }) {
  const name = labels(c);
  const picture = (key: string) => ({ src: mediaUrl(key), srcSet: srcSetOf(mediaUrl(key)) });
  return (
    <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
      {(["before", "after"] as const).map((side) => (
        <figure key={side} className="min-w-0">
          <div
            style={{ aspectRatio: shapeOf(c, 16 / 10) }}
            className="overflow-hidden rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface)"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- stored image, served as it is */}
            <img
              {...picture(side === "before" ? c.beforeKey : c.afterKey)}
              sizes="(min-width: 40rem) 40rem, 100vw"
              alt={`${name[side]}${c.title ? `: ${c.title}` : ""}`}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </div>
          <figcaption className="mt-2.5 font-semibold">{name[side]}</figcaption>
        </figure>
      ))}
    </div>
  );
}
