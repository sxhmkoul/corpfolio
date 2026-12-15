import { wrapOwnerCss } from "@/lib/custom-css/serve";

/**
 * The owner's sanitised CSS, as the single string child of a plain style element: React escapes "</style" in
 * it, and it stays where it is rendered (no href or precedence, so it is never hoisted or kept across pages).
 * The editor's preview finds it by data-owner-css to replace its text live.
 */
export function OwnerStyle({ css }: { css: string }) {
  return <style data-owner-css="">{wrapOwnerCss(css)}</style>;
}
