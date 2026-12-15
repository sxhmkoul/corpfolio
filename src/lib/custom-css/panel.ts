import { MAX_CSS_BYTES } from "./serve";

/** How many bytes a sheet takes against the limit. */
export function cssBytes(source: string): number {
  return new TextEncoder().encode(source).length;
}

export function overLimit(source: string): boolean {
  return cssBytes(source) > MAX_CSS_BYTES;
}

/** "4.2 KiB of 16 KiB", for the counter under the box. */
export function usage(source: string): string {
  const kib = (n: number) => (n / 1024).toFixed(1).replace(/\.0$/, "");
  return `${kib(cssBytes(source))} KiB of ${kib(MAX_CSS_BYTES)} KiB`;
}

/** The persistent row shown when a sheet wasn't saved, always saying what the site is still using. */
export function notSavedMessage(reason: string): string {
  const kept = "Your site still uses the last saved version.";
  // The checker's own "Couldn't check…" wording already reads as a sentence; a limit reason needs the prefix.
  return /^couldn't/i.test(reason)
    ? `${reason}. ${kept}`
    : `Not saved: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}. ${kept}`;
}

/** The box's text with `text` put over the selection, and where the cursor goes after it. */
export function insertAt(source: string, start: number, end: number, text: string) {
  const a = Math.max(0, Math.min(start, source.length));
  const b = Math.max(a, Math.min(end, source.length));
  return { value: source.slice(0, a) + text + source.slice(b), caret: a + text.length };
}

/** A url() an owner can name for their own uploaded image; the sanitiser accepts exactly this form. */
export function imageUrl(mediaKey: string): string {
  return `url(/media/${mediaKey})`;
}
