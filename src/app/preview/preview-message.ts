import { resolveTheme } from "@/components/site/themes";
import { wrapOwnerCss } from "@/lib/custom-css/serve";
import { parseSiteLook } from "@/lib/profile/site-look";

/** What the editor tells its preview: the theme as it is on screen, or the owner CSS to show (null: none). */
export type PreviewMessage = { kind: "look"; template: unknown; design: unknown } | { kind: "css"; css: string | null };

export type PreviewUpdate =
  { kind: "look"; theme: string; vars: Record<string, string> } | { kind: "css"; css: string | null };

/** The preview saying its listener is in place, so the editor can send what it is showing. */
export const PREVIEW_READY = { kind: "ready" } as const;

/** Whether a message is the preview frame announcing it is ready: same origin, from that frame's own window. */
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
  return null;
}

/** The text of the owner style element for a sheet; empty when there is none. Each message replaces the last. */
export function ownerStyleText(css: string | null): string {
  return css ? wrapOwnerCss(css) : "";
}
