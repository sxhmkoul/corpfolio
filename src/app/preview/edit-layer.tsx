"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { SitePart } from "@/lib/profile/library";
import { SECTION_LABELS, type SectionKey } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { tellEditor } from "./preview-bridge";
import { isPart, readPreviewMessage } from "./preview-message";

type Part = { key: SitePart; top: number; height: number };

const MARK_MS = 1800;
const LABELS: Record<SitePart, string> = {
  header: "Header",
  hero: "Introduction",
  ...SECTION_LABELS,
  footer: "Footer",
};
const PARTS = "[data-site-root] [data-section]";

/** Every part of the page and where it is, from the top of the document. */
const measure = (): Part[] =>
  [...document.querySelectorAll<HTMLElement>(PARTS)].flatMap((el) => {
    const { top, height } = el.getBoundingClientRect();
    return isPart(el.dataset.section) ? [{ key: el.dataset.section, top: top + window.scrollY, height }] : [];
  });

const tag =
  "absolute flex h-9 items-center gap-1.5 bg-ink px-3 text-lead font-semibold whitespace-nowrap text-background transition-opacity duration-150 outline-offset-2 hover:bg-graphite focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ink [&_svg]:size-4";
const seen = (on: boolean) => (on ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0");

/**
 * The editor's controls over its preview: an outline and a name on the part under the pointer, and a way to add
 * a section above or below it. A click anywhere on a part opens its settings in the editor, so links and
 * buttons on the page do nothing here. It lies over the site and outside it, where the owner's CSS can't reach.
 */
export function EditLayer() {
  const [parts, setParts] = useState<Part[]>([]);
  const [under, setUnder] = useState<SitePart | null>(null);
  const [marked, setMarked] = useState<SitePart | null>(null);
  /** The part whose "Add here" was used. Its spot stays marked while the owner chooses in the editor's menu. */
  const [adding, setAdding] = useState<SitePart | null>(null);

  useEffect(() => {
    const root = document.querySelector("[data-site-root]");
    const main = root?.querySelector("main");
    if (window.parent === window || !root || !main) return;
    const place = () => setParts(measure());

    // Pictures, fonts and theme changes resize parts; a new order only moves them.
    const resized = new ResizeObserver(place);
    for (const el of document.querySelectorAll(PARTS)) resized.observe(el);
    const moved = new MutationObserver(place);
    moved.observe(main, { childList: true });

    let y: number | null = null;
    const look = () => {
      if (y === null) return setUnder(null);
      const at = y + window.scrollY;
      setUnder(measure().findLast((p) => p.top <= at)?.key ?? null);
    };
    const point = (e: PointerEvent) => {
      y = e.clientY;
      look();
      if (e.type === "pointermove") setAdding(null); // the menu is closed, or the pointer couldn't be here
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // a finger always leaves; what it touched stays chosen
      y = null;
      look();
    };
    const choose = (e: MouseEvent) => {
      const part = (e.target as Element).closest<HTMLElement>(PARTS)?.dataset.section;
      if (!isPart(part)) return;
      e.preventDefault();
      e.stopPropagation();
      tellEditor({ kind: "pick", part });
    };

    let fade: ReturnType<typeof setTimeout>;
    const onMessage = (event: MessageEvent) => {
      const m = readPreviewMessage(event, { origin: window.location.origin, parent: window.parent });
      if (m?.kind !== "show" || !m.mark) return;
      clearTimeout(fade);
      setMarked(m.part);
      fade = setTimeout(() => setMarked(null), MARK_MS);
    };

    window.addEventListener("pointermove", point);
    window.addEventListener("pointerdown", point);
    window.addEventListener("scroll", look, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("click", choose, { capture: true });
    window.addEventListener("message", onMessage);
    return () => {
      resized.disconnect();
      moved.disconnect();
      clearTimeout(fade);
      window.removeEventListener("pointermove", point);
      window.removeEventListener("pointerdown", point);
      window.removeEventListener("scroll", look);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("click", choose, { capture: true });
      window.removeEventListener("message", onMessage);
    };
  }, []);

  const add = (key: "hero" | SectionKey, button: HTMLElement) => {
    const { left, top, width, height } = button.getBoundingClientRect();
    setAdding(key);
    tellEditor({ kind: "add", after: key === "hero" ? null : key, at: { left, top, width, height } });
  };

  return (
    <div data-edit-layer className="pointer-events-none absolute inset-x-0 top-0 z-50 font-sans">
      <style>{`[data-site-root] { cursor: pointer }`}</style>
      {parts.map(({ key, top, height }, i) => {
        const shown = key === under || key === marked;
        const next = parts[i + 1]?.key;
        return (
          <div key={key} className="absolute inset-x-0" style={{ top, height }}>
            <div
              data-outline={shown ? key : undefined}
              className={cn(
                "absolute inset-0 border-2 border-ink outline-1 -outline-offset-3 outline-background transition-opacity duration-150",
                shown ? "opacity-100" : "opacity-0",
              )}
            />
            <button
              type="button"
              onClick={() => tellEditor({ kind: "pick", part: key })}
              aria-label={`Edit ${LABELS[key]}`}
              // The header is only as tall as the owner's name, so its tag hangs below it.
              className={cn(tag, "left-0", key === "header" ? "top-full" : "top-0", seen(shown))}
            >
              <PencilIcon aria-hidden />
              {LABELS[key]}
            </button>
            {key === adding && <div className="absolute inset-x-0 -bottom-0.5 h-1 bg-ink" />}
            {key !== "header" && key !== "footer" && (
              <button
                type="button"
                aria-haspopup="menu"
                aria-label={`Add here, after ${LABELS[key]}`}
                onClick={(e) => add(key, e.currentTarget)}
                className={cn(
                  tag,
                  "-bottom-4.5 left-1/2 z-10 -translate-x-1/2",
                  seen(key === under || next === under || key === adding),
                )}
              >
                <PlusIcon aria-hidden />
                Add here
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
