"use client";

import { useEffect } from "react";
import { ownerStyleText, PREVIEW_READY, readPreviewMessage, type PreviewUpdate } from "./preview-message";

function apply(update: PreviewUpdate) {
  if (update.kind === "look") {
    const wrapper = document.querySelector("[data-site-root]")?.closest<HTMLElement>("[data-theme]");
    if (!wrapper) return;
    wrapper.setAttribute("data-theme", update.theme);
    for (const [name, value] of Object.entries(update.vars)) wrapper.style.setProperty(name, value);
    // The business card keeps fixed colours; only its caption follows the site's muted text.
    const card = wrapper.querySelector<HTMLElement>('[data-part="card"]');
    if (card && update.vars["--site-muted"]) card.style.color = update.vars["--site-muted"];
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
    // The editor sends its look once this listener exists; the iframe's load event can come before it does.
    if (window.parent !== window) window.parent.postMessage(PREVIEW_READY, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return null;
}
