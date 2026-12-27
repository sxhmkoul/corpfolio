"use client";

import { useEffect, useRef } from "react";

/** Longer than any entrance in site.css, after which the section goes back to plain, untouched markup. */
export const SETTLED_MS = 2200;

const PIECES = [
  '[data-part="heading"]',
  ".site-cover",
  ".site-cover ~ *",
  "[data-items] > :not(:has(.site-cover))",
  '[data-part="content"]:not(:has(.site-cover, [data-items]))',
].join();

/** What moves in a section: the section itself, or each piece of one that unfolds as the reader gets to it. */
export const movingParts = (section: HTMLElement): HTMLElement[] =>
  section.dataset.enter === "unfold" ? [...section.querySelectorAll<HTMLElement>(PIECES)] : [section];

/** What to watch for a piece. A picture still folded away has no area of its own to come into view. */
const watched = (el: HTMLElement) => (el.matches(".site-cover") ? el.parentElement! : el);

/**
 * Plays each section's chosen entrance as it scrolls into view. The page is complete without this: only a
 * section already below the screen is held back, and only for readers who haven't asked for less motion.
 */
export function SiteMotion() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = marker.current?.closest("[data-site-root]");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const waiting = [...root.querySelectorAll<HTMLElement>("[data-enter]")]
      .filter((el) => el.dataset.enter !== "none")
      .flatMap(movingParts)
      .filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    const play = (el: HTMLElement, turn: number) => {
      el.style.setProperty("--site-turn", String(turn));
      el.dataset.motion = "in";
      const t = setTimeout(() => {
        delete el.dataset.motion;
        el.style.removeProperty("--site-turn");
        timers.delete(t);
      }, SETTLED_MS);
      timers.add(t);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        let turn = 0;
        for (const e of entries) {
          // Also true for a section jumped past, by a link or the End key: it must not stay hidden above.
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          seen.unobserve(e.target);
          for (const el of waiting)
            if (el.dataset.motion === "wait" && watched(el) === e.target) play(el, Math.min(turn++, 5));
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const el of waiting) {
      el.dataset.motion = "wait";
      seen.observe(watched(el));
    }
    return () => {
      seen.disconnect();
      timers.forEach(clearTimeout);
      for (const el of waiting) delete el.dataset.motion;
    };
  }, []);
  return <span ref={marker} hidden />;
}
