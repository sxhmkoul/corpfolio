"use client";

import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { muted } from "./ui";

export type GalleryItem = { id: string; src: string; caption: string; shape: number };

const LIST: Record<string, string> = {
  grid: "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3",
  // The empty last item soaks up the leftover width, so a short last row isn't stretched.
  mosaic: "flex flex-wrap items-start gap-3 after:grow-[99] after:content-[''] sm:gap-4",
  rail: "flex snap-x snap-proximity items-start gap-4 overflow-x-auto pb-4",
};
const ITEM: Record<string, string> = {
  grid: "min-w-0",
  mosaic: "min-w-0 max-w-full grow-(--shape) basis-[calc(var(--shape)*9rem)] sm:basis-[calc(var(--shape)*16rem)]",
  // One height for the whole row; only a very wide picture is cropped, so the next one always peeks in.
  rail: "w-[min(88cqi,calc(var(--shape)*var(--rail)))] shrink-0 snap-start [--rail:min(22rem,55cqi)]",
};

/** The pictures, each a link to the full file, so they open with or without the viewer below. */
export function GalleryView({ items, layout }: { items: GalleryItem[]; layout: string }) {
  const [at, setAt] = useState<number | null>(null);
  const open = (e: MouseEvent, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // the reader asked for a new tab
    e.preventDefault();
    setAt(i);
  };
  return (
    <div className="[container-type:inline-size]">
      <ul data-items="" className={LIST[layout] ?? LIST.grid}>
        {items.map((g, i) => (
          <li key={g.id} style={{ "--shape": g.shape } as CSSProperties} className={ITEM[layout] ?? ITEM.grid}>
            <a
              href={g.src}
              onClick={(e) => open(e, i)}
              aria-label={`Open picture ${i + 1} of ${items.length}${g.caption ? `: ${g.caption}` : ""}`}
              className={cn(
                "block overflow-hidden rounded-(--site-radius) bg-(--site-surface) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--site-ink)",
                layout === "rail" ? "h-(--rail)" : layout === "mosaic" ? "aspect-(--shape)" : "aspect-[4/3]",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- stored image, served as it is */}
              <img src={g.src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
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
