"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProfileData } from "@/lib/profile/schema";
import { saveProfile } from "../actions";

export type SaveState =
  | { kind: "saved"; at: string }
  | { kind: "dirty" }
  | { kind: "saving" }
  /** Network trouble: we keep the edits and try again on our own. */
  | { kind: "retrying"; attempt: number }
  | { kind: "offline" }
  /** The server refused the data; retrying won't help until the user edits. */
  | { kind: "invalid"; message: string };

const DEBOUNCE_MS = 1000;
/** A choice, such as a layout or the order, is finished when it is made; only typing needs the wait. */
const CHOICE_MS = 100;
const BACKOFF_MS = [2_000, 5_000, 10_000, 30_000];

/** True when only the design or order of the page, or what each view shows, changed, and none of its headings. */
function isChoice(from: ProfileData, to: ProfileData) {
  const titles = (d: ProfileData) => Object.fromEntries(d.site.sections.map((s) => [s.key, s.title]));
  const [a, b] = [titles(from), titles(to)];
  return (
    (Object.keys(to) as (keyof ProfileData)[]).every((k) => k === "site" || k === "views" || from[k] === to[k]) &&
    Object.keys(b).every((k) => a[k] === b[k])
  );
}

/**
 * Saves the profile a second after the last edit, or at once after a choice. Network failures retry with
 * backoff and again as soon as the browser is back online; nothing typed is lost.
 */
export function useAutosave(data: ProfileData, updatedAt: string) {
  const [state, setState] = useState<SaveState>({ kind: "saved", at: updatedAt });
  const [savedAt, setSavedAt] = useState(updatedAt);
  const latest = useRef(data);
  const attempt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kind = useRef<SaveState["kind"]>("saved");
  useEffect(() => {
    kind.current = state.kind;
  }, [state.kind]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      fn();
    }, ms);
  }, []);

  // The save routine reschedules itself, so it lives in a ref the timers call through.
  const runRef = useRef<() => Promise<void>>(async () => undefined);
  const run = useCallback(() => runRef.current(), []);

  useEffect(() => {
    runRef.current = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setState({ kind: "offline" });
        return;
      }
      const sending = latest.current;
      setState({ kind: "saving" });
      try {
        const res = await saveProfile(sending);
        if (!res.ok) {
          attempt.current = 0;
          setState({ kind: "invalid", message: res.error });
          return;
        }
        attempt.current = 0;
        setSavedAt(res.value.updatedAt);
        // An edit made while this request was in flight still needs saving.
        if (latest.current !== sending) {
          setState({ kind: "dirty" });
          schedule(run, DEBOUNCE_MS);
        } else {
          setState({ kind: "saved", at: res.value.updatedAt });
        }
      } catch {
        const n = attempt.current++;
        setState({ kind: "retrying", attempt: n + 1 });
        schedule(run, BACKOFF_MS[Math.min(n, BACKOFF_MS.length - 1)]!);
      }
    };
  }, [run, schedule]);

  useEffect(() => {
    // Unchanged on the first render, and when the owner comes back to an editor that was kept in the background.
    if (latest.current === data) return;
    const wait = isChoice(latest.current, data) ? CHOICE_MS : DEBOUNCE_MS;
    latest.current = data;
    setState({ kind: "dirty" });
    schedule(run, wait);
  }, [data, run, schedule]);

  useEffect(() => {
    const online = () => {
      if (kind.current === "offline" || kind.current === "retrying") schedule(run, 0);
    };
    const offline = () => setState((s) => (s.kind === "saved" ? s : { kind: "offline" }));
    if (navigator.onLine) online(); // back online while another page was open
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      // Leaving for another page: send what is waiting now, so that page works from the owner's latest edits.
      if (timer.current) schedule(run, 0);
    };
  }, [run, schedule]);

  const pending = state.kind !== "saved";
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (pending) e.preventDefault();
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [pending]);

  const retryNow = useCallback(() => {
    attempt.current = 0;
    schedule(run, 0);
  }, [run, schedule]);

  return { state, savedAt, retryNow };
}
