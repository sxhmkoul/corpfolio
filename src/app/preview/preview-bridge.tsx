"use client";

import { useEffect } from "react";
import { mutedVar } from "@/components/site/themes";
import { SETTLED_MS } from "@/components/site/site-motion";
import { ownerStyleText, PREVIEW_READY, readPreviewMessage, type PreviewUpdate } from "./preview-message";

const SCROLL_KEY = "corpfolio-preview-scroll";

function showPart(part: string, play: boolean) {
  const el = document.querySelector<HTMLElement>(`[data-section="${part}"]`);
  if (!el) return;
  // A section with sample content has a note above it, which has to be seen too.
  const note = el.previousElementSibling?.matches("[data-sample-note]") ? el.previousElementSibling : null;
  (note ?? el).scrollIntoView({ block: "start" });
  if (!play || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.dataset.motion = "wait";
  void el.offsetHeight; // start from the hidden state, not from where the last run ended
  el.dataset.motion = "in";
  setTimeout(() => delete el.dataset.motion, SETTLED_MS);
}

function apply(update: PreviewUpdate) {
  if (update.kind === "show") return showPart(update.part, update.play);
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
    if (window.parent !== window) window.parent.postMessage(PREVIEW_READY, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("scroll", keepScroll);
    };
  }, []);
  return null;
}
