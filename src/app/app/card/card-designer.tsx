"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveCardStyle } from "../actions";
import { ShowCard } from "./show-card";
import { group, groupPad } from "@/components/ui/group";
import {
  CARD_FONT_KEYS,
  CARD_FONT_LABELS,
  CARD_LAYOUT_KEYS,
  CARD_LAYOUT_LABELS,
  CARD_STOCKS,
  type CardStyle,
} from "@/lib/profile/schema";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<typeof ShowCard>, "look"> & { initial: CardStyle };

const option =
  "border border-rule bg-card text-ink transition-colors hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink";

const FONT_SAMPLE: Record<CardStyle["font"], string> = {
  sans: "font-sans font-extrabold tracking-[-0.03em]",
  serif: "font-(family-name:--font-minimal) font-semibold",
  condensed: "font-(family-name:--font-ledger) font-bold",
};

/** The card with its look controls. Every change shows at once and saves on its own. */
export function CardDesigner({ initial, ...card }: Props) {
  const [look, setLook] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** A change waiting for its save to fire. */
  const pending = useRef<CardStyle | null>(null);

  /** Counts saves, so only the newest one may say "Saved": an older one finishing late must not. */
  const latest = useRef(0);

  const save = (next: CardStyle, delay = 0) => {
    setLook(next);
    setStatus("saving");
    pending.current = next;
    const n = ++latest.current;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      pending.current = null;
      startTransition(async () => {
        const res = await saveCardStyle(next);
        if (n === latest.current) setStatus(res.ok ? "saved" : "error");
      });
    }, delay);
  };
  // Leaving the screen (or the screen refreshing after a save) must not drop a change that hasn't been sent yet.
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (pending.current) void saveCardStyle(pending.current);
    },
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <ShowCard {...card} look={look} />

      <section className={cn(group, groupPad, "flex flex-col gap-5")} aria-labelledby="card-look">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="card-look" className="text-lead font-semibold">
            Card style
          </h2>
          <p className="text-small text-slate" role="status" aria-live="polite">
            {status === "saving" && "Saving…"}
            {status === "saved" && "Saved"}
            {status === "error" && <span className="text-danger">Couldn&apos;t save. Try again.</span>}
          </p>
        </div>
        <p className="text-small text-slate">
          This card is also the picture people see when your link is shared in WhatsApp, LinkedIn or Slack. Your phone
          number is on it only if you chose to show it on your profile: shown in link previews too. Copies in chats
          can&apos;t be removed later.
        </p>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-small font-semibold">Card stock</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(CARD_STOCKS).map(([key, s]) => (
              <button
                key={key}
                type="button"
                aria-pressed={look.stock === key}
                aria-label={s.label}
                title={s.label}
                onClick={() => save({ ...look, stock: key as CardStyle["stock"] })}
                className={cn(option, "size-10 p-1")}
              >
                <span className="block size-full border border-black/10" style={{ background: s.color }} />
              </button>
            ))}
            <label
              title="Your own colour"
              className={cn(
                option,
                "relative flex h-10 cursor-pointer items-center gap-2 px-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
                look.stock === "custom" && "border-ink ring-1 ring-ink",
              )}
            >
              <span className="block size-6 border border-black/10" style={{ background: look.custom }} />
              <span className="text-small">Your own</span>
              <input
                type="color"
                value={look.custom}
                aria-label="Your own card colour"
                onClick={() => look.stock !== "custom" && save({ ...look, stock: "custom" })}
                onChange={(e) => save({ ...look, stock: "custom", custom: e.target.value }, 400)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
          <p className="text-small text-slate">
            Text switches to black or white, whichever reads better. On darker cards the QR code sits on a white tile so
            phones can still scan it.
          </p>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-small font-semibold">Typeface</legend>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(7rem,100%),1fr))] gap-2">
            {CARD_FONT_KEYS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={look.font === f}
                onClick={() => save({ ...look, font: f })}
                className={cn(option, "flex flex-col items-start gap-1 px-3 py-2.5 text-left")}
              >
                <span className={cn("text-title leading-none", FONT_SAMPLE[f])}>Aa</span>
                <span className="text-small">{CARD_FONT_LABELS[f]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-small font-semibold">Layout</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {CARD_LAYOUT_KEYS.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={look.layout === l}
                onClick={() => save({ ...look, layout: l })}
                className={cn(option, "flex flex-col items-start gap-0.5 px-3 py-2.5 text-left")}
              >
                <span className="text-small font-semibold">{CARD_LAYOUT_LABELS[l].name}</span>
                <span className="text-small text-slate">{CARD_LAYOUT_LABELS[l].blurb}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </section>
    </div>
  );
}
