import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Shared pieces every section layout uses. They read only the theme's variables. */

export const display =
  "font-(family-name:--site-display) [font-weight:var(--site-display-weight)] tracking-(--site-display-tracking)";
/** A band's content column: centred, at the page width. */
export const frame = "mx-auto max-w-(--site-max) px-5 sm:px-8";
export const muted = "text-(--site-muted)";
export const prose = "max-w-[65ch] text-(length:--site-body-size) leading-[1.65]";
export const link =
  "text-(--site-link) underline decoration-(--site-rule) decoration-1 underline-offset-[0.2em] transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--site-ink)";

export function SiteButton({ className, primary, ...props }: ComponentProps<"a"> & { primary?: boolean }) {
  return (
    <a
      data-part="button"
      {...props}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-(--site-radius) px-5 text-[0.95rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--site-ink)",
        primary
          ? "bg-(--site-accent) text-(--site-on-accent) hover:opacity-90"
          : "border border-(--site-ink)/35 hover:border-(--site-ink)",
        className,
      )}
    />
  );
}

/** A tag or language, as a plain bordered label. */
export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span
      data-part="tag"
      className="rounded-(--site-radius) border border-(--site-rule) px-2 py-0.5 text-[0.85rem] text-(--site-muted)"
    >
      {children}
    </span>
  );
}
