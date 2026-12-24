import { REMOTE_OPTIONS, STATUS_OPTIONS, type ProfileData } from "./schema";

/** Only http(s) links reach a page; anything else (javascript:, data:) is dropped. */
export function safeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** A link the owner is typing, or null until it is a full web address: half-typed text must not reach a page. */
export function webUrl(raw: string): string | null {
  const url = safeUrl(raw);
  return url && /\.[^.]+$/.test(new URL(url).hostname) ? url : null;
}

/** Whether an address can receive mail as written. "localhost" is the built-in local account's. */
export const isEmail = (raw: string) =>
  /^[^\s@,;]+@(localhost|[^\s@,;.]+(\.[^\s@,;.]+)*\.[^\s@,;.]{2,})$/.test(raw.trim());

export function prettyUrl(raw: string) {
  return raw.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/** The card's contact lines, in print order: email, phone only if shown, city, then links. */
export function cardDetails(b: ProfileData["basics"]): string[] {
  return [b.email, b.showPhone ? b.phone : "", b.location, ...b.links.map((l) => prettyUrl(l.url))].filter(Boolean);
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function statusLabel(basics: ProfileData["basics"]) {
  return STATUS_OPTIONS[basics.status];
}

export function workSetup(basics: ProfileData["basics"]) {
  return basics.remote === "any" ? "" : REMOTE_OPTIONS[basics.remote];
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** Text cut to a length at the end of a word, for places that show only so much of it. */
export function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,;:.]+$/, "")}…`;
}
