"use client";

import { useEffect, useRef } from "react";

/** Longer than any entrance in site.css, after which the section goes back to plain, untouched markup. */
export const SETTLED_MS = 2200;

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
    const waiting = [...root.querySelectorAll<HTMLElement>("[data-enter]")].filter(
      (el) => el.dataset.enter !== "none" && el.getBoundingClientRect().top > window.innerHeight,
    );
    const play = (el: HTMLElement) => {
      el.dataset.motion = "in";
      const t = setTimeout(() => {
        delete el.dataset.motion;
        timers.delete(t);
      }, SETTLED_MS);
      timers.add(t);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Also true for a section jumped past, by a link or the End key: it must not stay hidden above.
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          seen.unobserve(e.target);
          play(e.target as HTMLElement);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const el of waiting) {
      el.dataset.motion = "wait";
      seen.observe(el);
    }
    return () => {
      seen.disconnect();
      timers.forEach(clearTimeout);
      for (const el of waiting) delete el.dataset.motion;
    };
  }, []);
  return <span ref={marker} hidden />;
}
