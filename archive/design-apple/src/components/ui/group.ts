/**
 * Grouped surfaces, the iOS Settings model: white groups resting on the porcelain page with no
 * outline, and rows inside separated by hairlines inset from the leading edge.
 *
 *   <ul className={group}>
 *     <li className={groupRow}>…</li>
 *   </ul>
 */
export const group = "rounded-2xl bg-card";

/** A row in a group. The hairline starts where the text starts and runs to the far edge. */
export const groupRow =
  "ml-4 flex min-h-14 items-center gap-4 border-t border-rule py-3 pr-4 first:border-t-0 sm:ml-5 sm:pr-5";

/** Padding for a group that holds a form rather than rows. */
export const groupPad = "p-4 sm:p-5";
