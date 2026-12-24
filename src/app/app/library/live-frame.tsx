"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** The part of a page a frame shows, in its own pixels before scaling. 1280 is a laptop's width. */
export type FrameSize = { width: number; height: number };

/**
 * A page drawn small: a real one, scaled to the space it is given, loaded as it nears the screen. It is a
 * picture to the reader. Nothing inside can be reached by pointer, keyboard or screen reader.
 */
export function LiveFrame({ src, size: { width, height } }: { src: string; size: FrameSize }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [loaded, setLoaded] = useState("");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth > 0) setScale(el.clientWidth / width);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [width]);
  return (
    <div
      ref={box}
      inert
      aria-hidden
      className="relative overflow-hidden bg-mist"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {scale > 0 && (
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
          style={{ width, height, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}
