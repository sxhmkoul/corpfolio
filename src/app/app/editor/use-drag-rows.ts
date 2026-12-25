"use client";

import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { flushSync } from "react-dom";

/** Movement before a press on the grip becomes a drag. */
const LIFT_PX = 4;
/** How close to the top or bottom of the window the page starts to scroll. */
const EDGE_PX = 96;
const SETTLE = { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

/** A row in the air, and the slot it would land in, measured from the top of the list. */
type Drag = { key: string; slot: { top: number; height: number } };

/**
 * Dragging the rows of a list into another order by a grip, with a mouse, a pen or a finger. The row stays
 * under the pointer while the others step aside to open the slot it will land in.
 * Rows that can move carry `data-drag`; the list has to be their offset parent. Escape puts the row back.
 *
 * It is the quick way, never the only one: each row also has buttons that move it.
 */
export function useDragRows<Key extends string>(
  list: RefObject<HTMLElement | null>,
  {
    onLift,
    onDrop,
    onTap,
  }: {
    /** The row has left its place. A good time to close anything tall. */
    onLift: () => void;
    /** Dropped after another row, or first of all for null. */
    onDrop: (key: Key, after: Key | null) => void;
    /** Pressed without being dragged. */
    onTap: (key: Key) => void;
  },
) {
  const [drag, setDrag] = useState<Drag | null>(null);

  const start = (e: ReactPointerEvent<HTMLElement>, key: Key) => {
    const ol = list.current;
    const grip = e.currentTarget;
    const row = grip.closest<HTMLElement>("[data-drag]");
    if (!ol || !row || !e.isPrimary || e.button !== 0) return;
    e.preventDefault(); // no text selection
    grip.setPointerCapture(e.pointerId);

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rows = () => [...ol.querySelectorAll<HTMLElement>("[data-drag]")];
    const from = rows().indexOf(row);
    const held = e.clientY - row.getBoundingClientRect().top;
    const startY = e.clientY;
    let y = e.clientY;
    let to = from;
    let lifted = false;
    let frame = 0;

    const follow = () => {
      const near = y < EDGE_PX ? y - EDGE_PX : Math.max(0, y - (window.innerHeight - EDGE_PX));
      if (near) window.scrollBy({ top: near / 6, behavior: "instant" });

      const all = rows();
      const others = all.filter((r) => r !== row);
      const top = ol.getBoundingClientRect().top + ol.clientTop;
      // offsetTop leaves the row's own transform out, so this is right even when the page moves under it.
      const last = all.at(-1)!;
      const lowest = last.offsetTop + last.offsetHeight - row.offsetHeight;
      const at = Math.min(Math.max(y - held - top, all[0]!.offsetTop), lowest);
      row.style.transform = `translateY(${at - row.offsetTop}px)`;

      to = others.filter((r) => top + r.offsetTop + r.offsetHeight / 2 < y).length;
      const height = row.offsetHeight;
      others.forEach((r, i) => {
        // The rows it has passed fill the place it left.
        const step = i >= from && i < to ? -height : i < from && i >= to ? height : 0;
        r.style.transition = calm ? "" : `transform ${SETTLE.duration}ms ${SETTLE.easing}`;
        r.style.transform = step ? `translateY(${step}px)` : "";
      });
      const above = others[to - 1];
      const slot = to > from ? above!.offsetTop + above!.offsetHeight - height : all[to]!.offsetTop;
      setDrag((d) => (d?.key === key && d.slot.top === slot ? d : { key, slot: { top: slot, height } }));
      frame = requestAnimationFrame(follow);
    };

    const onMove = (m: PointerEvent) => {
      y = m.clientY;
      if (lifted || Math.abs(y - startY) < LIFT_PX) return;
      lifted = true;
      flushSync(onLift);
      follow();
    };
    const end = (drop: boolean) => {
      cancelAnimationFrame(frame);
      grip.removeEventListener("pointermove", onMove);
      grip.removeEventListener("pointerup", onUp);
      grip.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, { capture: true });
      if (!lifted) return drop ? onTap(key) : undefined;
      follow(); // the pointer may have moved since the last frame
      cancelAnimationFrame(frame);

      // Every row slides from where it was to where it now belongs.
      const were = new Map(rows().map((r) => [r, r.getBoundingClientRect().top]));
      const after = (rows().filter((r) => r !== row)[to - 1]?.dataset.drag ?? null) as Key | null;
      for (const r of were.keys()) r.style.transform = r.style.transition = "";
      flushSync(() => {
        setDrag(null);
        if (drop && to !== from) onDrop(key, after);
      });
      if (calm) return;
      for (const [r, was] of were) {
        const moved = was - r.getBoundingClientRect().top;
        if (moved) r.animate([{ transform: `translateY(${moved}px)` }, { transform: "none" }], SETTLE);
      }
    };
    const onUp = () => end(true);
    const onCancel = () => end(false);
    const onKey = (k: KeyboardEvent) => {
      if (k.key !== "Escape") return;
      k.preventDefault();
      end(false);
    };
    grip.addEventListener("pointermove", onMove);
    grip.addEventListener("pointerup", onUp);
    grip.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, { capture: true });
  };

  return { drag, start };
}
