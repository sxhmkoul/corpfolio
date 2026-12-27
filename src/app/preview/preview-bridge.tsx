"use client";

import { useEffect } from "react";
import { inTone } from "@/components/site/artwork";
import { mutedVar, toneOn } from "@/components/site/themes";
import { SETTLED_MS, movingParts } from "@/components/site/site-motion";
import type { SectionKey } from "@/lib/profile/schema";
import { ownerStyleText, readPreviewMessage, type PreviewReply, type PreviewUpdate } from "./preview-message";

const SCROLL_KEY = "corpfolio-preview-scroll";

const find = (part: string) => document.querySelector<HTMLElement>(`[data-site-root] [data-section="${part}"]`);
/** The note above a section that holds sample content. It belongs with its section. */
const noteOf = (el: HTMLElement) =>
  el.previousElementSibling?.matches("[data-sample-note]") ? el.previousElementSibling : null;

export const tellEditor = (reply: PreviewReply) => window.parent.postMessage(reply, window.location.origin);

/** Puts the sections in this order now. The save that follows reloads the page with the same order. */
function reorder(keys: SectionKey[]) {
  const wanted = keys.flatMap((k) => find(k) ?? []);
  const now = [...document.querySelectorAll<HTMLElement>("[data-site-root] main > [data-section]")];
  const moving = now.filter((el) => wanted.includes(el));
  if (moving.every((el, i) => el === wanted[i])) return;
  for (const el of wanted) el.parentElement!.append(...[noteOf(el), el].filter((n) => n !== null));
}

function showPart(part: string, play: boolean) {
  const el = find(part);
  if (!el) return;
  // Not scrollIntoView, which would also scroll the editor around this frame.
  const top = noteOf(el) ?? el;
  const margin = parseFloat(getComputedStyle(top).scrollMarginTop) || 0;
  window.scrollTo({ top: top.getBoundingClientRect().top + window.scrollY - margin, behavior: "instant" });
  if (!play || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const parts = movingParts(el);
  for (const p of parts) p.dataset.motion = "wait";
  void el.offsetHeight; // start from the hidden state, not from where the last run ended
  for (const p of parts) p.dataset.motion = "in";
  setTimeout(() => parts.forEach((p) => delete p.dataset.motion), SETTLED_MS);
}

function apply(update: PreviewUpdate) {
  if (update.kind === "show") return showPart(update.part, update.play);
  if (update.kind === "order") return reorder(update.keys);
  if (update.kind === "look") {
    const wrapper = document.querySelector("[data-site-root]")?.closest<HTMLElement>("[data-theme]");
    if (!wrapper) return;
    wrapper.setAttribute("data-theme", update.theme);
    for (const [name, value] of Object.entries(update.vars)) wrapper.style.setProperty(name, value);
    // The business card keeps fixed colours; only its caption follows the site's muted text.
    for (const card of wrapper.querySelectorAll<HTMLElement>('[data-part="card"]')) {
      const muted = update.vars[mutedVar(card.closest<HTMLElement>("[data-surface]")?.dataset.surface)];
      if (muted) card.style.color = muted;
    }
    // Sculptures have one set of pictures for dark backgrounds and one for pale ones.
    for (const art of wrapper.querySelectorAll<HTMLElement>(".site-art")) {
      const tone = toneOn(update.vars, art.closest<HTMLElement>("[data-surface]")?.dataset.surface);
      if (art.dataset.tone === tone) continue;
      art.dataset.tone = tone;
      for (const img of art.querySelectorAll("img")) {
        img.srcset = inTone(img.srcset, tone);
        img.src = inTone(img.src, tone);
      }
    }
    return;
  }
  let style = document.querySelector<HTMLStyleElement>("style[data-owner-css]");
  if (!style) {
    if (!update.css) return;
    style = document.createElement("style");
    style.setAttribute("data-owner-css", "");
    document.body.append(style);
  }
  style.textContent = ownerStyleText(update.css);
}

/**
 * The editor's preview, kept in step with the editor without reloading: the editor posts the theme as it is on
 * screen and the checked owner CSS, and this applies them to the page. Used only by /preview.
 */
export function PreviewBridge() {
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const update = readPreviewMessage(event, { origin: window.location.origin, parent: window.parent });
      if (update) apply(update);
    };
    window.addEventListener("message", onMessage);
    // Each save reloads the preview; keep the owner where they were instead of jumping to the top.
    const keepScroll = () => sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    if (window.parent !== window) {
      window.scrollTo({ top: Number(sessionStorage.getItem(SCROLL_KEY)) || 0, behavior: "instant" });
      window.addEventListener("scroll", keepScroll, { passive: true });
    }
    // The editor sends its look once this listener exists; the iframe's load event can come before it does.
    if (window.parent !== window) tellEditor({ kind: "ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("scroll", keepScroll);
    };
  }, []);
  return null;
}
