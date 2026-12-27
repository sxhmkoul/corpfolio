import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { display } from "./ui";

const WIDE = /[mwMW@%]/;
const NARROW = /[iljtfrI1.,'’|!()-]/;
const CAPITAL = /\p{Lu}/u;

/** How wide a text's longest word is, in ordinary letters: "mm" is wider than "ll". */
export function wordUnits(text: string): number {
  const width = (word: string) =>
    [...word].reduce((n, c) => n + (WIDE.test(c) ? 1.5 : NARROW.test(c) ? 0.6 : CAPITAL.test(c) ? 1.2 : 1), 0);
  return Math.max(3, ...text.split(/\s+/).map(width));
}

/**
 * The `--units` a fitted size divides by. Together with the theme's `--site-glyph`, the width of an ordinary
 * letter in its heading face, it is how many ems the longest word needs.
 */
export const fitStyle = (text: string) => ({ "--units": wordUnits(text).toFixed(1) }) as CSSProperties;

/**
 * A name as large as `max` allows without its longest word breaking, in whatever face the theme uses. Only a
 * word too long to be readable that way still wraps. The nearest size container is what it has to fit.
 */
export function FitName({
  as: Tag,
  name,
  max,
  within = 1,
  className,
  children,
}: {
  as: "h1" | "p";
  name: string;
  /** The largest size, as a CSS length. */
  max: string;
  /** The share of the container's width the name may use. */
  within?: number;
  className?: string;
  /** The name again, for a design that moves its words. */
  children?: ReactNode;
}) {
  return (
    <Tag
      style={{ ...fitStyle(name), "--fit-max": max, "--fit-width": `${within * 100}cqi` } as CSSProperties}
      className={cn(
        display,
        "text-[length:max(1.35rem,min(var(--fit-max),calc(var(--fit-width)/(var(--units)*var(--site-glyph)))))]",
        className,
      )}
    >
      {children ?? name}
    </Tag>
  );
}

/** What a fitted size measures itself against. Not for a box sized by its content: it would collapse. */
export const fitWithin = "[container-type:inline-size]";
