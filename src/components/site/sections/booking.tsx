import { bookingUrl } from "@/lib/profile/format";
import type { SectionProps } from "../types";
import { display, muted, prose, SiteButton } from "../ui";

/**
 * A way to book time with the owner, on whatever booking page they already use. banner: a large invitation.
 * details: the invitation beside the facts. It says where the button leads, since that is another site.
 */
export function Booking({ ctx, layout }: SectionProps) {
  const b = ctx.profile.data.booking;
  const href = bookingUrl(b.url);
  if (!href) return null;
  const host = new URL(href).hostname.replace(/^www\./, "");
  const intro = b.intro || "Pick a time that suits you.";
  const facts = [
    { name: "Length", value: b.length },
    { name: "Where", value: b.place },
    { name: "When", value: b.hours },
  ].filter((f) => f.value);
  const action = (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <SiteButton href={href} rel="noopener noreferrer" primary>
        {b.button || "Book a time"}
      </SiteButton>
      <p className={`text-[0.95rem] ${muted}`}>Opens {host}</p>
    </div>
  );
  if (layout === "details") {
    return (
      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <div className="flex flex-col gap-7">
          <p className={prose}>{intro}</p>
          {action}
        </div>
        {facts.length > 0 && (
          <dl className="self-start border-t border-(--site-rule)">
            {facts.map((f) => (
              <div key={f.name} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-(--site-rule) py-3">
                <dt className="font-semibold">{f.name}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <p className={`${display} max-w-[26ch] text-[clamp(1.75rem,4.2vw,3.25rem)] leading-[1.08] text-balance`}>
        {intro}
      </p>
      {facts.length > 0 && (
        <ul className={`flex flex-wrap gap-x-8 gap-y-1.5 ${muted}`}>
          {facts.map((f) => (
            <li key={f.name}>{f.value}</li>
          ))}
        </ul>
      )}
      {action}
    </div>
  );
}
