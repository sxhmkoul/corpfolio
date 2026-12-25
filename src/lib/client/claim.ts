import { useSyncExternalStore } from "react";

/**
 * The name someone typed on the landing page, kept in their own browser until they have signed in and
 * chosen a link. It is never put in an address, so it stays out of logs and away from the sign-in service.
 */
const KEY = "corpfolio:claim";
const KEEP_MS = 24 * 60 * 60 * 1000;

/** Browsers can refuse storage, such as in private windows. The name is then simply typed again. */
function attempt<T>(run: () => T, otherwise: T): T {
  try {
    return run();
  } catch {
    return otherwise;
  }
}

export function keepClaim(name: string) {
  const kept = name.trim().slice(0, 80);
  attempt(() => {
    if (kept) localStorage.setItem(KEY, JSON.stringify({ name: kept, at: Date.now() }));
    else localStorage.removeItem(KEY);
  }, undefined);
}

export const clearClaim = () => keepClaim("");

export function readClaim(): string {
  return attempt(() => {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { name?: unknown; at?: unknown } | null;
    if (typeof kept?.name !== "string" || typeof kept.at !== "number") return "";
    return Date.now() - kept.at < KEEP_MS ? kept.name.slice(0, 80) : "";
  }, "");
}

const subscribe = () => () => undefined;

/** The kept name, or "" when there is none and while the page is drawn on the server. */
export const useClaim = () => useSyncExternalStore(subscribe, readClaim, () => "");
