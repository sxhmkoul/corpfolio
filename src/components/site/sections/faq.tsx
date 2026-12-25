import { PlusIcon } from "lucide-react";
import type { SectionProps } from "../types";
import { prose } from "../ui";

/** accordion: questions that fold open, with no script needed. open: every answer beside its question. */
export function Faq({ ctx, layout }: SectionProps) {
  const items = ctx.profile.data.faq.filter((f) => f.question && f.answer);
  if (layout === "open") {
    return (
      <div className="@container">
        <dl data-items="" className="border-t border-(--site-rule)">
          {items.map((f) => (
            <div
              key={f.id}
              className="grid gap-x-12 gap-y-2 border-b border-(--site-rule) py-6 @2xl:grid-cols-[2fr_3fr]"
            >
              <dt className="text-[1.1rem] leading-snug font-semibold">{f.question}</dt>
              <dd className={`${prose} whitespace-pre-line`}>{f.answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div data-items="" className="border-t border-(--site-rule)">
      {items.map((f) => (
        <details key={f.id} className="group border-b border-(--site-rule)">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[1.15rem] leading-snug font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--site-ink) [&::-webkit-details-marker]:hidden">
            {f.question}
            <PlusIcon
              aria-hidden
              className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"
            />
          </summary>
          <p className={`${prose} pb-6 whitespace-pre-line`}>{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
