import { resolveTheme } from "@/components/site/themes";
import { wrapOwnerCss } from "@/lib/custom-css/serve";
import { SECTION_KEYS } from "@/lib/profile/schema";
import { parseSiteLook } from "@/lib/profile/site-look";

export type PreviewMessage =
  | { kind: "look"; template: unknown; design: unknown }
  | { kind: "css"; css: string | null }
  /** Scroll to a part of the page; `play` also runs that section's movement. */
  | { kind: "show"; part: string; play: boolean };

export type PreviewUpdate =
  | { kind: "look"; theme: string; vars: Record<string, string> }
  | { kind: "css"; css: string | null }
  | { kind: "show"; part: string; play: boolean };

const PARTS: readonly unknown[] = ["header", "hero", ...SECTION_KEYS, "footer"];

export const PREVIEW_READY = { kind: "ready" } as const;

export function isPreviewReady(
  event: { origin: string; source: unknown; data: unknown },
  editor: { origin: string; frame: unknown },
): boolean {
  const m = event.data as { kind?: unknown } | null;
  return (
    event.origin === editor.origin &&
    editor.frame !== null &&
    event.source === editor.frame &&
    typeof m === "object" &&
    m !== null &&
    m.kind === PREVIEW_READY.kind
  );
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
  if (m.kind === "show" && PARTS.includes(m.part)) return { kind: "show", part: m.part!, play: m.play === true };
  return null;
}

export function ownerStyleText(css: string | null): string {
  return css ? wrapOwnerCss(css) : "";
}
