"use client";

import { useEffect, useRef } from "react";
import { counting } from "./counting";

const COUNT_MS = 1800;

/**
 * A figure that counts up as it scrolls into view. The page always holds the real figure: it is only replaced
 * while the count runs, so readers without JavaScript, on paper or asking for less motion see it as written.
 * One already on screen when the page opens stays still rather than dropping to zero.
 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const text = el?.firstChild;
    const show = counting(value);
    if (!el || !text || !show) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      text.nodeValue = value;
      el.style.minWidth = "";
    };
    const seen = new IntersectionObserver(([entry]) => {
      // Jumped past, by a link or the End key: nothing left to count for.
      if (!entry!.isIntersecting && entry!.boundingClientRect.top > 0) return;
      seen.disconnect();
      if (!entry!.isIntersecting) return;
      el.style.minWidth = `${el.offsetWidth}px`;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, now - start) / COUNT_MS);
        if (t === 1) return finish();
        text.nodeValue = show(1 - (1 - t) ** 4);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    seen.observe(el);
    window.addEventListener("beforeprint", finish);
    return () => {
      seen.disconnect();
      window.removeEventListener("beforeprint", finish);
      finish();
    };
  }, [value]);
  return (
    <span ref={ref} className="inline-block">
      {value}
    </span>
  );
}
