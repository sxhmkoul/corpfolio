"use client";

import { ArrowLeftIcon, ArrowRightIcon, GripVerticalIcon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { addTags, moveTag, renameTag, TAG_LENGTH } from "@/lib/profile/tags";
import { cn } from "@/lib/utils";

/** Movement before a press becomes a drag, so a click still opens the name. */
const LIFT_PX = 4;
const STEP = { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

const iconButton =
  "grid size-9 shrink-0 place-items-center text-slate transition-colors hover:bg-mist hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-35";

/**
 * Skills and tags. Type to add, click one to rename it, drag it to another place. While one is being renamed it
 * also has buttons that move it, for the keyboard and anyone who can't drag.
 */
export function TagsField({
  label,
  value,
  onChange,
  max,
  hint,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  max: number;
  hint?: string;
}) {
  const [draft, setDraft] = useState("");
  /** The one being renamed, and what is typed so far. */
  const [editing, setEditing] = useState<{ tag: string; text: string } | null>(null);
  const [problem, setProblem] = useState("");
  const [said, setSaid] = useState("");
  /** The order while one is in the air. It is only kept when it is dropped. */
  const [flying, setFlying] = useState<{ tag: string; order: string[] } | null>(null);
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const adder = useRef<HTMLInputElement>(null);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const shown = flying?.order ?? value;
  const full = value.length >= max;

  const nameButton = (tag: string) =>
    [...(list.current?.querySelectorAll<HTMLElement>("[data-tag]") ?? [])]
      .find((el) => el.dataset.tag === tag)
      ?.querySelector<HTMLElement>("[data-name]");

  const add = (text = draft) => {
    if (!text.trim()) return;
    onChange(addTags(value, text, max));
    setDraft("");
  };

  const open = (tag: string) => {
    setProblem("");
    setEditing({ tag, text: tag });
  };
  /** Keeps the new name. One that is taken stays open to be changed, unless the owner has moved on. */
  const rename = (leaving: boolean) => {
    if (!editing) return;
    const next = renameTag(value, editing.tag, editing.text);
    if (!next) {
      setProblem(`${editing.text.trim()} is already in the list.`);
      if (leaving) setEditing(null);
      return;
    }
    const at = value.indexOf(editing.tag);
    flushSync(() => {
      if (next[at] !== editing.tag) onChange(next);
      setProblem("");
      setEditing(null);
    });
    if (!leaving) nameButton(next[at]!)?.focus();
  };
  const step = (by: -1 | 1) => {
    if (!editing) return;
    const to = value.indexOf(editing.tag) + by;
    slide(() => onChange(moveTag(value, editing.tag, to)));
    setSaid(`${editing.tag} is now ${to + 1} of ${value.length}`);
  };
  const remove = (tag: string) => {
    const at = value.indexOf(tag);
    setEditing(null);
    setProblem("");
    onChange(value.filter((t) => t !== tag));
    const undo = () => onChange(moveTag(addTags(latest.current, tag, max), tag, at));
    toast(`Removed “${tag}”`, { action: { label: "Undo", onClick: undo } });
    (nameButton(value[at + 1] ?? value[at - 1] ?? "") ?? adder.current)?.focus();
  };

  /** Makes a change to the order and lets every tag slide from where it was, except the one in the hand. */
  const slide = (change: () => void, held?: Element) => {
    const items = [...(list.current?.children ?? [])] as HTMLElement[];
    const were = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
    flushSync(change);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [el, was] of were) {
      if (el === held) continue;
      el.getAnimations().forEach((a) => a.cancel());
      const now = el.getBoundingClientRect();
      const [x, y] = [was.left - now.left, was.top - now.top];
      if (x || y) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], STEP);
    }
  };

  const lift = (e: ReactPointerEvent<HTMLLIElement>, tag: string) => {
    const ul = list.current;
    const chip = e.currentTarget;
    const pressed = e.target as HTMLElement;
    if (!ul || !e.isPrimary || e.button !== 0 || pressed.closest("[data-remove]") || editing?.tag === tag) return;
    // A finger drags by the grip only, so the page still scrolls from anywhere else.
    if (e.pointerType !== "mouse" && !pressed.closest("[data-grip]")) return;
    const from = { x: e.clientX, y: e.clientY };
    const box = chip.getBoundingClientRect();
    const held = { x: from.x - box.left, y: from.y - box.top };
    let order = value;
    let lifted = false;

    const follow = (x: number, y: number) => {
      const top = ul.getBoundingClientRect();
      chip.style.transform = `translate(${x - held.x - top.left - chip.offsetLeft}px, ${y - held.y - top.top - chip.offsetTop}px)`;
    };
    const onMove = (m: PointerEvent) => {
      const { clientX: x, clientY: y } = m;
      if (!lifted) {
        if (Math.hypot(x - from.x, y - from.y) < LIFT_PX) return;
        lifted = true;
        chip.setPointerCapture(m.pointerId);
        flushSync(() => {
          setEditing(null);
          setProblem("");
          setFlying({ tag, order });
        });
      }
      // Its place is after every tag on the rows above the pointer, and those left of it on the same row.
      const top = ul.getBoundingClientRect();
      const others = ([...ul.children] as HTMLElement[]).filter((el) => el !== chip);
      const to = others.filter((el) => {
        const above = top.top + el.offsetTop + el.offsetHeight <= y;
        const level = top.top + el.offsetTop <= y;
        return above || (level && top.left + el.offsetLeft + el.offsetWidth / 2 < x);
      }).length;
      const next = moveTag(order, tag, to);
      if (next.some((t, i) => t !== order[i])) {
        order = next;
        slide(() => setFlying({ tag, order }), chip);
      }
      follow(x, y);
    };
    const end = (keep: boolean) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, { capture: true });
      if (!lifted) return;
      // The click that ends a drag isn't a click on the name.
      const stop = (c: MouseEvent) => c.stopPropagation();
      window.addEventListener("click", stop, { capture: true });
      setTimeout(() => window.removeEventListener("click", stop, { capture: true }));
      const was = chip.getBoundingClientRect();
      flushSync(() => {
        setFlying(null);
        if (keep && order !== value) onChange(order);
      });
      chip.style.transform = "";
      if (keep) setSaid(`${tag} is now ${order.indexOf(tag) + 1} of ${order.length}`);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const now = chip.getBoundingClientRect();
      chip.animate(
        [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: "none" }],
        STEP,
      );
    };
    const onUp = () => end(true);
    const onCancel = () => end(false);
    const onKey = (k: KeyboardEvent) => {
      if (k.key !== "Escape" || !lifted) return;
      k.preventDefault();
      end(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, { capture: true });
  };

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-small font-semibold">
        {label}
      </label>
      {value.length > 0 && (
        <ul ref={list} className="relative mt-2 flex flex-wrap gap-1.5">
          {shown.map((tag, i) =>
            editing?.tag === tag ? (
              <li
                key={tag}
                data-tag={tag}
                className="flex max-w-full items-center border border-ink bg-card text-small"
              >
                <button
                  type="button"
                  aria-label={`Move ${tag} earlier`}
                  disabled={i === 0}
                  // Keeps the name open: leaving it would save and close it.
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => step(-1)}
                  className={iconButton}
                >
                  <ArrowLeftIcon className="size-4" aria-hidden />
                </button>
                <input
                  autoFocus
                  aria-label={`Rename ${tag}`}
                  aria-invalid={Boolean(problem)}
                  aria-describedby={problem ? `${id}-problem` : undefined}
                  value={editing.text}
                  maxLength={TAG_LENGTH}
                  size={Math.max(4, editing.text.length + 1)}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    setProblem("");
                    setEditing({ tag, text: e.target.value });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      rename(false);
                    }
                    if (e.key === "Escape") {
                      flushSync(() => {
                        setProblem("");
                        setEditing(null);
                      });
                      nameButton(tag)?.focus();
                    }
                  }}
                  onBlur={(e) => {
                    // Going to this tag's own buttons isn't leaving it.
                    if (e.relatedTarget && e.currentTarget.parentElement?.contains(e.relatedTarget)) return;
                    rename(true);
                  }}
                  enterKeyHint="done"
                  className="h-9 min-w-0 bg-transparent px-1 text-base outline-none md:text-small"
                />
                <button
                  type="button"
                  aria-label={`Move ${tag} later`}
                  disabled={i === shown.length - 1}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => step(1)}
                  className={iconButton}
                >
                  <ArrowRightIcon className="size-4" aria-hidden />
                </button>
              </li>
            ) : (
              <li
                key={tag}
                data-tag={tag}
                onPointerDown={(e) => lift(e, tag)}
                className={cn(
                  "flex max-w-full items-center border border-rule bg-card text-small select-none",
                  flying?.tag === tag && "z-10 cursor-grabbing shadow-card ring-1 ring-ink",
                )}
              >
                <span
                  aria-hidden
                  data-grip
                  title="Drag to move"
                  className="grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center text-slate active:cursor-grabbing"
                >
                  <GripVerticalIcon className="size-3.5" />
                </span>
                <button
                  type="button"
                  data-name
                  title="Rename"
                  aria-label={`${tag}, rename or move`}
                  onClick={() => open(tag)}
                  className="h-9 min-w-0 truncate px-1 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                >
                  {tag}
                </button>
                <button
                  type="button"
                  data-remove
                  aria-label={`Remove ${tag}`}
                  onClick={() => remove(tag)}
                  className={iconButton}
                >
                  <XIcon className="size-3.5" aria-hidden />
                </button>
              </li>
            ),
          )}
        </ul>
      )}
      {problem && (
        <p id={`${id}-problem`} role="alert" className="mt-1.5 text-caption text-danger">
          {problem}
        </p>
      )}
      <Input
        ref={adder}
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          }
        }}
        onPaste={(e) => {
          const text = e.clipboardData.getData("text");
          if (!/[,;\n•]/.test(text)) return;
          e.preventDefault();
          add(`${draft}${text}`);
        }}
        onBlur={() => add()}
        enterKeyHint="done"
        placeholder={full ? `You've reached the limit of ${max}.` : "Type and press Enter, or paste a list"}
        disabled={full}
        className="mt-2"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-caption text-slate">
          {hint}
        </p>
      )}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
