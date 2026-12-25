import { resolveTheme } from "@/components/site/themes";
import { wrapOwnerCss } from "@/lib/custom-css/serve";
import type { SitePart } from "@/lib/profile/library";
import { SECTION_KEYS, type SectionKey } from "@/lib/profile/schema";
import { parseSiteLook } from "@/lib/profile/site-look";

/** Scroll to a part of the page. `play` also runs that section's movement; `mark` outlines it for a moment. */
type Show = { kind: "show"; part: SitePart; play: boolean; mark: boolean };
/** The shown sections from top to bottom, for the page to follow before the save has reloaded it. */
type Order = { kind: "order"; keys: SectionKey[] };

export type PreviewMessage =
  { kind: "look"; template: unknown; design: unknown } | { kind: "css"; css: string | null } | Show | Order;

export type PreviewUpdate =
  { kind: "look"; theme: string; vars: Record<string, string> } | { kind: "css"; css: string | null } | Show | Order;

export type Box = { left: number; top: number; width: number; height: number };

/** What the preview tells the editor. */
export type PreviewReply =
  /** Its listener is in place. */
  | { kind: "ready" }
  /** The owner chose a part of the page to change. */
  | { kind: "pick"; part: SitePart }
  /** The owner wants a new section after this one, or first of all for null. `at` is the button they used. */
  | { kind: "add"; after: SectionKey | null; at: Box };

const isSection = (key: unknown): key is SectionKey => (SECTION_KEYS as readonly unknown[]).includes(key);
export const isPart = (key: unknown): key is SitePart =>
  key === "header" || key === "hero" || key === "footer" || isSection(key);

/** A message the editor may act on, or null. Only its own preview frame, on the same origin, is listened to. */
export function readPreviewReply(
  event: { origin: string; source: unknown; data: unknown },
  editor: { origin: string; frame: unknown },
): PreviewReply | null {
  if (event.origin !== editor.origin || editor.frame === null || event.source !== editor.frame) return null;
  const m = event.data as { kind?: unknown; part?: unknown; after?: unknown; at?: unknown } | null;
  if (!m || typeof m !== "object") return null;
  if (m.kind === "ready") return { kind: "ready" };
  if (m.kind === "pick" && isPart(m.part)) return { kind: "pick", part: m.part };
  if (m.kind === "add" && (m.after === null || isSection(m.after))) {
    const { left, top, width, height } = (m.at ?? {}) as Partial<Box>;
    if (![left, top, width, height].every(Number.isFinite)) return null;
    return { kind: "add", after: m.after, at: { left: left!, top: top!, width: width!, height: height! } };
  }
  return null;
}

/** Sheets are at most 16 KiB; allow room for the sanitiser's output, and no more. */
const MAX_CSS_CHARS = 64 * 1024;

/**
 * A message the preview may act on, or null. Only the page's own parent window, on the same origin, is
 * listened to; anything else, and anything malformed, changes nothing.
 */
export function readPreviewMessage(
  event: { origin: string; source: unknown; data: unknown },
  page: { origin: string; parent: unknown },
): PreviewUpdate | null {
  if (event.origin !== page.origin || event.source !== page.parent) return null;
  const m = event.data as Partial<PreviewMessage> | null;
  if (!m || typeof m !== "object") return null;

  if (m.kind === "look") {
    const look = parseSiteLook({ template: m.template, design: m.design });
    if (!look) return null;
    return {
      kind: "look",
      theme: look.template,
      vars: resolveTheme(look.template, look.design).vars as Record<string, string>,
    };
  }
  if (m.kind === "css") {
    if (m.css === null) return { kind: "css", css: null };
    if (typeof m.css === "string" && m.css.length <= MAX_CSS_CHARS) return { kind: "css", css: m.css };
  }
  if (m.kind === "show" && isPart(m.part))
    return { kind: "show", part: m.part, play: m.play === true, mark: m.mark === true };
  if (m.kind === "order" && Array.isArray(m.keys)) return { kind: "order", keys: m.keys.filter(isSection) };
  return null;
}

export function ownerStyleText(css: string | null): string {
  return css ? wrapOwnerCss(css) : "";
}
