"use client";

import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { fillRows, type RowPlace } from "./rows";
import { srcSetOf } from "@/lib/media/url";
import { muted } from "./ui";

export type GalleryItem = { id: string; src: string; caption: string; shape: number };

const LIST: Record<string, string> = {
  // Six narrow columns on a wide screen: three pictures of two, or two of three where a last row would fall short.
  grid: "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-6",
  mosaic: "flex flex-wrap items-start gap-(--gap) [--gap:0.75rem] sm:[--gap:1rem]",
  rail: "flex snap-x snap-proximity items-start gap-4 overflow-x-auto pb-4",
};
const ITEM: Record<string, string> = {
  grid: "min-w-0",
  // The hair's breadth less keeps rounding from pushing a row's last picture onto the next.
  mosaic:
    "w-[calc((100%-var(--gaps)*var(--gap))*var(--share)-0.1px)] sm:w-[calc((100%-var(--gaps-wide)*var(--gap))*var(--share-wide)-0.1px)]",
  // One height for the whole row; only a very wide picture is cropped, so the next one always peeks in.
  rail: "w-[min(88cqi,calc(var(--shape)*var(--rail)))] shrink-0 snap-start [--rail:min(22rem,55cqi)]",
};

/** How many of the grid's columns a picture takes, so neither the two-across nor the three-across grid ends in a hole. */
function gridSpan(i: number, n: number) {
  const pairs = n % 3 === 0 ? 0 : n % 3 === 2 ? 2 : Math.min(n, 4);
  return cn(n % 2 === 1 && i === 0 && "col-span-2", i >= n - pairs ? "lg:col-span-3" : "lg:col-span-2");
}

const placeOf = (phone: RowPlace, wide: RowPlace) => ({
  "--share": phone.share,
  "--gaps": phone.gaps,
  "--share-wide": wide.share,
  "--gaps-wide": wide.gaps,
});

/** The pictures, each a link to the full file, so they open with or without the viewer below. */
export function GalleryView({ items, layout }: { items: GalleryItem[]; layout: string }) {
  const [at, setAt] = useState<number | null>(null);
  const open = (e: MouseEvent, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // the reader asked for a new tab
    e.preventDefault();
    setAt(i);
  };
  const shapes = items.map((g) => g.shape);
  const phone = fillRows(shapes, 1.9);
  const wide = fillRows(shapes, 3.4);
  return (
    <div className="[container-type:inline-size]">
      <ul data-items="" className={LIST[layout] ?? LIST.grid}>
        {items.map((g, i) => (
          <li
            key={g.id}
            style={{ "--shape": g.shape, ...(layout === "mosaic" && placeOf(phone[i]!, wide[i]!)) } as CSSProperties}
            className={cn(ITEM[layout] ?? ITEM.grid, layout === "grid" && gridSpan(i, items.length))}
          >
            <a
              href={g.src}
              onClick={(e) => open(e, i)}
              aria-label={`Open picture ${i + 1} of ${items.length}${g.caption ? `: ${g.caption}` : ""}`}
              className={cn(
                "site-cover block cursor-zoom-in overflow-hidden rounded-(--site-radius) bg-(--site-surface) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--site-ink)",
                layout === "rail" ? "h-(--rail)" : layout === "mosaic" ? "aspect-(--shape)" : "aspect-[4/3]",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- stored image, served as it is */}
              <img
                src={g.src}
                srcSet={srcSetOf(g.src)}
                sizes="(min-width: 40rem) 40rem, 100vw"
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            </a>
            {g.caption && <p className={`mt-2 text-[0.92rem] leading-snug ${muted}`}>{g.caption}</p>}
          </li>
        ))}
      </ul>
      {at !== null && <Viewer items={items} at={at} onMove={setAt} onClose={() => setAt(null)} />}
    </div>
  );
}

const control =
  "grid size-11 shrink-0 place-items-center text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white";

/**
 * One picture at a time over the whole screen. A native modal dialog: it holds focus, closes on Escape and hands
 * focus back. Its colours are fixed, so a picture always sits on black whatever the site's palette.
 */
function Viewer({
  items,
  at,
  onMove,
  onClose,
}: {
  items: GalleryItem[];
  at: number;
  onMove: (at: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);
  const step = (d: number) => onMove((at + d + items.length) % items.length);
  const item = items[at]!;
  const many = items.length > 1;
  return (
    <dialog
      ref={dialog}
      aria-label="Picture viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (many && e.key === "ArrowRight") step(1);
        if (many && e.key === "ArrowLeft") step(-1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overscroll-contain bg-black p-0 text-white"
    >
      <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="flex items-center justify-between pl-5">
          <p className="text-[0.95rem] tabular-nums">
            {at + 1} of {items.length}
          </p>
          <button type="button" aria-label="Close" className={control} onClick={() => dialog.current?.close()}>
            <XIcon aria-hidden />
          </button>
        </div>
        {/* A click beside the picture closes, as readers expect. */}
        <div
          className="grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center px-3 sm:px-14"
          onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- stored image, any size */}
          <img key={item.id} src={item.src} alt={item.caption} className="max-h-full max-w-full object-contain" />
        </div>
        <div className="flex min-h-16 items-center justify-between gap-3 px-1 py-2">
          {many ? (
            <button type="button" aria-label="Previous picture" className={control} onClick={() => step(-1)}>
              <ChevronLeftIcon aria-hidden />
            </button>
          ) : (
            <span />
          )}
          <p aria-live="polite" className="max-w-[65ch] text-center text-[0.98rem] leading-snug">
            {item.caption || <span className="sr-only">Picture {at + 1}</span>}
          </p>
          {many ? (
            <button type="button" aria-label="Next picture" className={control} onClick={() => step(1)}>
              <ChevronRightIcon aria-hidden />
            </button>
          ) : (
            <span />
          )}
        </div>
      </div>
    </dialog>
  );
}
