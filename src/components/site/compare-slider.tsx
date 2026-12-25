"use client";

import { srcSetOf } from "@/lib/media/url";
import { MoveHorizontalIcon } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";

const label = "absolute bottom-3 bg-black/80 px-2.5 py-1 text-[0.9rem] font-semibold text-white";

/**
 * Two pictures in one frame with a line to drag between them. Dragging works anywhere on the picture and leaves
 * up-and-down scrolling to the page; the range input underneath gives the keyboard and screen readers the same
 * control. Before the script runs, the frame shows half of each.
 */
export function CompareSlider({
  before,
  after,
  labels,
  title,
  shape,
}: {
  before: string;
  after: string;
  labels: { before: string; after: string };
  title: string;
  shape: number;
}) {
  const [at, setAt] = useState(50);
  /** Where the press began, and whether it has become a drag of the line rather than a scroll of the page. */
  const press = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.round(Math.min(100, Math.max(0, ((e.clientX - box.left) / box.width) * 100)) * 10) / 10);
  };
  return (
    <div
      style={{ aspectRatio: shape }}
      className="relative isolate cursor-ew-resize touch-pan-y overflow-hidden rounded-(--site-radius) border border-(--site-rule) bg-(--site-surface) select-none"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // A mouse takes the line at once. A finger may be starting to scroll the page, so it has to move sideways.
        const mouse = e.pointerType === "mouse";
        press.current = { x: e.clientX, y: e.clientY, dragging: mouse };
        e.currentTarget.setPointerCapture(e.pointerId);
        if (mouse) follow(e);
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p) return;
        const across = Math.abs(e.clientX - p.x);
        if (across > 6 && across > Math.abs(e.clientY - p.y)) p.dragging = true;
        if (p.dragging) follow(e);
      }}
      onPointerUp={(e) => {
        const p = press.current;
        const tap = p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6;
        if (p?.dragging || tap) follow(e);
        press.current = null;
      }}
      onPointerCancel={() => (press.current = null)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- stored image, served as it is */}
      <img
        src={after}
        srcSet={srcSetOf(after)}
        sizes="(min-width: 80rem) 80rem, 100vw"
        alt={`${labels.after}${title ? `: ${title}` : ""}`}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 size-full object-cover"
      />
      <span aria-hidden className={`${label} right-3`}>
        {labels.after}
      </span>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- stored image, served as it is */}
        <img
          src={before}
          srcSet={srcSetOf(before)}
          sizes="(min-width: 80rem) 80rem, 100vw"
          alt={`${labels.before}${title ? `: ${title}` : ""}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="size-full object-cover"
        />
        <span aria-hidden className={`${label} left-3`}>
          {labels.before}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(at)}
        onChange={(e) => setAt(Number(e.target.value))}
        aria-label={`Compare ${labels.before} and ${labels.after}${title ? `: ${title}` : ""}`}
        aria-valuetext={`${Math.round(at)}% ${labels.before}`}
        className="peer sr-only"
      />
      <div
        aria-hidden
        style={{ left: `${at}%` }}
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)] peer-focus-visible:[&>span]:shadow-[0_0_0_3px_white,0_0_0_6px_black]"
      >
        <span className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center bg-white text-black shadow-[0_0_0_1px_rgb(0_0_0/0.35)]">
          <MoveHorizontalIcon className="size-5" />
        </span>
      </div>
    </div>
  );
}
