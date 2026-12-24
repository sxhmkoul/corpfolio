"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** The part of a page a frame shows, in its own pixels before scaling. 1280 is a laptop's width. */
export type FrameSize = {
  width: number;
  height: number;
  /** On a phone the page is drawn at a phone's width, so its words can be read, and cut at this height. */
  phone: number;
};

const PHONE_WIDTH = 390;
const PHONE = "(max-width: 639px)"; // Tailwind's max-sm, which sets the box's shape below

/**
 * A page drawn small: a real one, scaled to the space it is given, loaded as it nears the screen. It is a
 * picture to the reader. Nothing inside can be reached by pointer, keyboard or screen reader.
 */
export function LiveFrame({ src, size, tone }: { src: string; size: FrameSize; tone?: string }) {
  const box = useRef<HTMLDivElement>(null);
  /** The page's width and how much it is shrunk by, once the box has been measured. */
  const [fit, setFit] = useState<{ width: number; scale: number } | null>(null);
  const [loaded, setLoaded] = useState("");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === 0) return;
      const width = window.matchMedia(PHONE).matches ? PHONE_WIDTH : size.width;
      setFit({ width, scale: el.clientWidth / width });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [size.width]);
  return (
    <div
      ref={box}
      inert
      aria-hidden
      className="relative aspect-(--shape) overflow-hidden bg-mist max-sm:aspect-(--shape-phone)"
      style={
        {
          "--shape": `${size.width} / ${size.height}`,
          "--shape-phone": `${PHONE_WIDTH} / ${size.phone}`,
          backgroundColor: tone, // the page's own colour while it loads
        } as CSSProperties
      }
    >
      {fit && (
        <iframe
          // A new frame for each address: changing a frame's src would add a step to the browser's Back button.
          key={src}
          src={src}
          title=""
          tabIndex={-1}
          loading="lazy"
          onLoad={() => setLoaded(src)}
          className={cn(
            "pointer-events-none absolute top-0 left-0 max-w-none origin-top-left border-0 transition-opacity duration-200 motion-reduce:transition-none",
            loaded === src ? "opacity-100" : "opacity-0",
          )}
          style={{
            width: fit.width,
            height: fit.width === size.width ? size.height : size.phone,
            transform: `scale(${fit.scale})`,
          }}
        />
      )}
    </div>
  );
}
