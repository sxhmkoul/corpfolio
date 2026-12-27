import type { SectionProps } from "../types";
import { cn } from "@/lib/utils";
import { display, muted, Tag } from "../ui";

/**
 * tags: each skill as a label. columns: a plain list in columns, for long lists. wall: every skill set large, run
 * together like a sentence.
 */
export function Skills({ ctx, layout }: SectionProps) {
  const skills = ctx.profile.data.skills;
  if (layout === "columns") {
    return (
      <ul data-items="" className="columns-2 gap-10 text-[1.05rem] leading-[1.9] sm:columns-3">
        {skills.map((s) => (
          <li key={s} className="break-inside-avoid">
            {s}
          </li>
        ))}
      </ul>
    );
  }
  if (layout === "wall") {
    return (
      <ul
        className={cn(
          display,
          "site-wall leading-[1.12] text-pretty",
          skills.length > 18 ? "text-[clamp(1.4rem,3vw,2.25rem)]" : "text-[clamp(1.75rem,5vw,3.75rem)]",
        )}
      >
        {skills.map((s, i) => (
          <li key={s} className="inline">
            {s}
            {i < skills.length - 1 && <span className={muted}>, </span>}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul data-items="" className="flex flex-wrap gap-2">
      {skills.map((s) => (
        <li key={s}>
          <Tag>{s}</Tag>
        </li>
      ))}
    </ul>
  );
}
