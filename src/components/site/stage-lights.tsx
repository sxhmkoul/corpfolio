"use client";

import { useEffect, useRef } from "react";

const MOVES = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
/** The share of the remaining distance covered in one 60 Hz frame. */
const FOLLOW = 0.075;

/**
 * Lets the pointer carry the lamps across the introduction: to the left the text-coloured lamp is stronger, to
 * the right the accent one. It also holds the lights down until the sculpture has loaded, so a slow connection
 * still sees them come up. Without it, the sculpture is simply lit.
 */
export function StageLights() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = marker.current?.closest<HTMLElement>("[data-part='stage']");
    const art = stage?.querySelector<HTMLElement>(".site-art");
    const [key, fill] = art?.querySelectorAll("img") ?? [];
    if (!stage || !art || !key || !fill) return;

    let gone = false;
    if (!key.complete || !fill.complete) {
      art.dataset.lit = "wait";
      void Promise.allSettled([key.decode(), fill.decode()]).then(() => {
        if (!gone) delete art.dataset.lit;
      });
    }

    /** The still picture, and the moving one over it when there is one (StageMoves). */
    const light = (still: HTMLElement, opacity: number, transform: string) => {
      for (const layer of still.parentElement!.children) {
        (layer as HTMLElement).style.opacity = String(opacity);
        (layer as HTMLElement).style.transform = transform;
      }
    };
    const now = { x: 0, y: 0 };
    const goal = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;
    const draw = (time: number) => {
      const share = 1 - (1 - FOLLOW) ** Math.min(4, (time - last) / (1000 / 60));
      last = time;
      now.x += (goal.x - now.x) * share;
      now.y += (goal.y - now.y) * share;
      const move = `translate3d(${(-14 * now.x).toFixed(2)}px, ${(-9 * now.y).toFixed(2)}px, 0)`;
      light(key, 1 - 0.62 * Math.max(0, now.x), move);
      light(fill, 0.85 + (now.x > 0 ? 0.15 : 0.65) * now.x, move);
      const settled = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.002;
      frame = settled ? 0 : requestAnimationFrame(draw);
    };
    const go = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const follow = (e: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      goal.x = ((e.clientX - box.left) / box.width) * 2 - 1;
      goal.y = ((e.clientY - box.top) / box.height) * 2 - 1;
      go();
    };
    const rest = () => {
      goal.x = goal.y = 0;
      go();
    };
    const moves = window.matchMedia(MOVES).matches;
    if (moves) {
      stage.addEventListener("pointermove", follow);
      stage.addEventListener("pointerleave", rest);
    }
    return () => {
      gone = true;
      delete art.dataset.lit;
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", follow);
      stage.removeEventListener("pointerleave", rest);
      for (const img of [key, fill]) img.removeAttribute("style");
    };
  }, []);

  return <span ref={marker} hidden />;
}
