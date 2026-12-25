"use client";

import { useCallback, useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { readPreviewReply, type PreviewMessage, type PreviewReply } from "@/app/preview/preview-message";
import type { SitePart } from "@/lib/profile/library";
import type { SectionKey } from "@/lib/profile/schema";
import type { SiteLook } from "@/lib/profile/site-look";

/** How long a part stays the one to point at: long enough for the save that follows to reload the page. */
const POINT_MS = 3000;

/** The element holding the preview's frames: the page on show, and while there is one, the page loading to replace it. */
export type PreviewBox = RefObject<HTMLDivElement | null>;

const framesIn = (box: PreviewBox) => [...(box.current?.querySelectorAll("iframe") ?? [])];

function post(box: PreviewBox, message: PreviewMessage) {
  for (const frame of framesIn(box)) frame.contentWindow?.postMessage(message, window.location.origin);
}

const lookMessage = (look: SiteLook): PreviewMessage => ({
  kind: "look",
  template: look.template,
  design: look.design,
});

/**
 * Talks to the editor's preview iframe. It sends the theme and the order of the page as they are on screen and
 * the checked owner CSS, and sends them again whenever the iframe loads or announces it is ready: a reload
 * (after a content save or a view change) renders the stored page, which may be behind a change that hasn't
 * been saved yet.
 */
export function usePreviewChannel() {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<{
    look?: SiteLook;
    css?: string | null;
    keys?: SectionKey[];
    /**
     * What to show when the page is next ready, and on any load up to `stay` later. A null `until` waits for
     * that first load however long it takes; a time is for a part already on show, and passes.
     */
    next?: { part: SitePart; play: boolean; mark: boolean; until: number | null; stay: number };
  }>({});

  const postLook = useCallback((look: SiteLook) => {
    last.current.look = look;
    post(box, lookMessage(look));
  }, []);

  /** The owner CSS the preview should show; null shows none. Only ever the sanitiser's output. */
  const postCss = useCallback((css: string | null) => {
    last.current.css = css;
    post(box, { kind: "css", css });
  }, []);

  /** The shown sections from top to bottom. The page follows at once, ahead of the save. */
  const postOrder = useCallback((keys: SectionKey[]) => {
    last.current.keys = keys;
    post(box, { kind: "order", keys });
  }, []);

  /** Brings a part of the page into view. Its movement can only play once the save has reloaded the preview. */
  const showPart = useCallback((part: SitePart, play = false) => {
    if (play) last.current.next = { part, play, mark: false, until: null, stay: 0 };
    post(box, { kind: "show", part, play: false, mark: false });
  }, []);

  /** Brings a part into view after the next save, for one that may not be on the page until then. */
  const showOnceSaved = useCallback((part: SitePart) => {
    last.current.next = { part, play: false, mark: false, until: null, stay: 0 };
  }, []);

  /**
   * Brings a part into view and outlines it for a moment: this is the one that was added, moved or chosen.
   * `saving` says a change comes with it, so the page is about to load again.
   */
  const pointAt = useCallback((part: SitePart, saving = false) => {
    const until = saving ? null : Date.now() + POINT_MS;
    last.current.next = { part, play: false, mark: true, until, stay: POINT_MS };
    post(box, { kind: "show", part, play: false, mark: true });
  }, []);

  const replay = useCallback(() => {
    if (last.current.look) post(box, lookMessage(last.current.look));
    if (last.current.css !== undefined) post(box, { kind: "css", css: last.current.css });
    if (last.current.keys) post(box, { kind: "order", keys: last.current.keys });
  }, []);

  // The preview announces itself once its listener is in place; its load event can come before that.
  usePreviewReplies(box, (reply) => {
    if (reply.kind !== "ready") return;
    replay();
    const next = last.current.next;
    if (!next || (next.until !== null && Date.now() > next.until)) return void (last.current.next = undefined);
    post(box, { kind: "show", part: next.part, play: next.play, mark: next.mark });
    next.until ??= Date.now() + next.stay;
  });

  return { box, postLook, postCss, postOrder, showPart, showOnceSaved, pointAt, onLoad: replay };
}

/** Listens to what the preview tells the editor, and which of its frames said it. */
export function usePreviewReplies(box: PreviewBox, onReply: (reply: PreviewReply, frame: HTMLIFrameElement) => void) {
  const heard = useEffectEvent(onReply);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = framesIn(box).find((f) => f.contentWindow === event.source);
      const reply = frame && readPreviewReply(event, { origin: window.location.origin, frame: frame.contentWindow });
      if (reply) heard(reply, frame);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [box]);
}
