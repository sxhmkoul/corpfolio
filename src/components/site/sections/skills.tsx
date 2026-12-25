import type { SectionProps } from "../types";
import { Tag } from "../ui";

/** tags: each skill as a label. columns: a plain list in columns, for long lists. */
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
