"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { isPreviewReady, type PreviewMessage } from "@/app/preview/preview-message";
import type { SiteLook } from "@/lib/profile/site-look";

function post(frame: RefObject<HTMLIFrameElement | null>, message: PreviewMessage) {
  frame.current?.contentWindow?.postMessage(message, window.location.origin);
}

function postLookTo(frame: RefObject<HTMLIFrameElement | null>, look: SiteLook) {
  post(frame, { kind: "look", template: look.template, design: look.design });
}

/**
 * Talks to the editor's preview iframe. It sends the theme as it is on screen and the checked owner CSS, and
 * sends both again whenever the iframe loads or announces it is ready: a reload (after a content save or a view change) renders the
 * stored page, which may be behind a change that hasn't been saved yet.
 */
export function usePreviewChannel() {
  const frame = useRef<HTMLIFrameElement>(null);
  const last = useRef<{ look?: SiteLook; css?: string | null; next?: { part: string; play: boolean } }>({});

  const postLook = useCallback((look: SiteLook) => {
    last.current.look = look;
    postLookTo(frame, look);
  }, []);

  /** The owner CSS the preview should show; null shows none. Only ever the sanitiser's output. */
  const postCss = useCallback((css: string | null) => {
    last.current.css = css;
    post(frame, { kind: "css", css });
  }, []);

  /** Brings a part of the page into view. Its movement can only play once the save has reloaded the preview. */
  const showPart = useCallback((part: string, play = false) => {
    if (play) last.current.next = { part, play };
    post(frame, { kind: "show", part, play: false });
  }, []);

  /** Brings a part into view after the next save, for one that may not be on the page until then. */
  const showOnceSaved = useCallback((part: string) => {
    last.current.next = { part, play: false };
  }, []);

  const replay = useCallback(() => {
    if (last.current.look) postLookTo(frame, last.current.look);
    if (last.current.css !== undefined) post(frame, { kind: "css", css: last.current.css });
  }, []);

  // The preview announces itself once its listener is in place; its load event can come before that.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const ready = isPreviewReady(event, {
        origin: window.location.origin,
        frame: frame.current?.contentWindow ?? null,
      });
      if (!ready) return;
      replay();
      if (last.current.next) post(frame, { kind: "show", ...last.current.next });
      last.current.next = undefined;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [replay]);

  return { frame, postLook, postCss, showPart, showOnceSaved, onLoad: replay };
}
