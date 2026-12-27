"use client";

import { useEffect, useRef } from "react";
import type { ArtworkKey } from "@/lib/profile/site-options";

/** The share of the way to the reader's place covered in one 60 Hz frame. It smooths the jumps of a mouse wheel. */
const FOLLOW = 0.16;
/** The movement is over when this much of the introduction has been scrolled past. */
const SPAN = 0.78;
/** Decoded steps kept at once. Each is a large bitmap, so a phone can't hold them all. */
const KEEP = 12;

/** Splits a file from scripts/art/pack.mjs into its pictures. */
function unpack(file: ArrayBuffer): Blob[] {
  const view = new DataView(file);
  const count = view.getUint32(0, true);
  let at = 4 * (count + 1);
  return Array.from({ length: count }, (_, i) => {
    const size = view.getUint32(4 * (i + 1), true);
    at += size;
    return new Blob([new Uint8Array(file, at - size, size)], { type: "image/webp" });
  });
}

/**
 * Moves the sculpture behind an introduction as the reader scrolls. Every step is a finished picture; this draws the
 * one that belongs to the reader's place over the still picture, which stays the first step. The steps are asked for
 * once the page has loaded, and never for a reader who wants less motion or less data.
 */
export function StageMoves({ art: name }: { art: ArtworkKey }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = marker.current?.closest<HTMLElement>("[data-part='stage']");
    const art = stage?.querySelector<HTMLElement>(".site-art");
    const stills = [...(art?.querySelectorAll<HTMLImageElement>(".site-lamp > img") ?? [])];
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!stage || !art || stills.length !== 2 || connection?.saveData) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const stop = new AbortController();
    const { signal } = stop;
    const layers = stills.map((still) => {
      const canvas = document.createElement("canvas");
      canvas.style.cssText = still.style.cssText; // the pointer may have moved the lamps already
      still.after(canvas);
      return canvas;
    });
    let steps: Blob[] = [];
    let tone: string | undefined;
    const ready = new Map<number, ImageBitmap>();
    const coming = new Set<number>();
    let now = 0;
    let goal = 0;
    let frame = 0;
    let last = 0;

    const forget = () => {
      for (const picture of ready.values()) picture.close();
      ready.clear();
    };

    const decode = (i: number) => {
      if (!steps[i] || ready.has(i) || coming.has(i) || coming.size > 3) return;
      const from = steps;
      coming.add(i);
      createImageBitmap(from[i]!)
        .then((picture) => {
          if (signal.aborted || from !== steps) return picture.close();
          ready.set(i, picture);
          if (ready.size > KEEP) {
            const far = [...ready.keys()].reduce((a, b) => (Math.abs(b - now) > Math.abs(a - now) ? b : a));
            ready.get(far)!.close();
            ready.delete(far);
          }
          go();
        })
        .catch(() => {})
        .finally(() => coming.delete(i));
    };

    const paint = (i: number, share: number) => {
      const picture = ready.get(i);
      if (!picture) return false;
      const size = picture.width;
      layers.forEach((canvas, lamp) => {
        if (canvas.width !== size) canvas.width = canvas.height = size;
        const pen = canvas.getContext("2d");
        if (!pen) return;
        pen.globalAlpha = share;
        pen.drawImage(picture, 0, lamp * size, size, size, 0, 0, size, size);
      });
      return true;
    };

    /** Draws the place between two steps, or the nearest step there is. */
    const show = () => {
      if (now === 0) return void delete art.dataset.moving;
      const low = Math.floor(now);
      if (paint(low, 1)) {
        if (now > low) paint(low + 1, now - low);
      } else {
        const near = [...ready.keys()].sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
        if (near === undefined) return;
        paint(near, 1);
      }
      art.dataset.moving = "";
    };

    const draw = (time: number) => {
      const share = 1 - (1 - FOLLOW) ** Math.min(4, (time - last) / (1000 / 60));
      last = time;
      now += (goal - now) * share;
      // Rests on a step, never between two.
      if (Math.abs(goal - now) < 0.02) now = goal;
      const way = goal < now ? -1 : 1;
      const at = way > 0 ? Math.floor(now) : Math.ceil(now);
      for (const ahead of [0, 1, 2, 3]) decode(at + way * ahead);
      show();
      frame = now === goal ? 0 : requestAnimationFrame(draw);
    };
    const go = () => {
      if (frame || !steps.length) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const follow = () => {
      if (!steps.length) return;
      const box = stage.getBoundingClientRect();
      const past = Math.min(1, Math.max(0, -box.top / (box.height * SPAN)));
      goal = Math.round(past * (steps.length - 1));
      if (goal !== now) go();
    };

    const load = async () => {
      if (signal.aborted || art.dataset.tone === tone) return;
      const wanted = (tone = art.dataset.tone);
      steps = [];
      forget();
      delete art.dataset.moving;
      const size = window.matchMedia("(min-width: 48rem)").matches ? 960 : 640;
      try {
        const answer = await fetch(`/art/${name}-${wanted}-move-${size}.bin`, { signal, priority: "low" });
        if (!answer.ok) return;
        const pictures = unpack(await answer.arrayBuffer());
        if (signal.aborted || wanted !== tone) return;
        steps = pictures;
        follow();
        for (const i of [0, 1, 2]) decode(i);
      } catch {
        // The still picture stays.
      }
    };

    // The editor's preview changes the tone in place when the owner changes colours.
    const retone = new MutationObserver(() => void load());
    const begin = () => {
      void load();
      retone.observe(art, { attributeFilter: ["data-tone"] });
    };
    // The library shows many sites at once in frames; one of those loads its steps only when it is scrolled.
    if (window.top !== window) window.addEventListener("scroll", begin, { once: true, passive: true, signal });
    else if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true, signal });
    window.addEventListener("scroll", follow, { passive: true, signal });
    window.addEventListener("resize", follow, { passive: true, signal });

    return () => {
      stop.abort();
      retone.disconnect();
      cancelAnimationFrame(frame);
      forget();
      delete art.dataset.moving;
      for (const canvas of layers) canvas.remove();
    };
  }, [name]);

  return <span ref={marker} hidden />;
}
