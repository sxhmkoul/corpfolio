import { BusinessCard } from "@/components/business-card";
import { prettyUrl, safeUrl } from "@/lib/profile/format";
import type { SectionProps } from "../types";
import { cn } from "@/lib/utils";
import { link, prose, SiteButton, tap } from "../ui";

/** card: the owner's business card, which turns over, beside the ways to reach them. simple: just the ways. */
export function Contact({ ctx, layout }: SectionProps) {
  const b = ctx.profile.data.basics;
  // A very long first name would break across the button.
  const firstName = b.name.split(" ")[0];
  const ways = (
    <div className="flex flex-col gap-6">
      <p className={prose}>
        {b.email ? "The quickest way to reach me is email." : "Save my contact details to your phone."}
      </p>
      <ul className="flex flex-col text-[1.05rem]">
        {b.email && (
          <li>
            <a className={cn(link, tap)} href={`mailto:${b.email}`}>
              {b.email}
            </a>
          </li>
        )}
        {b.phone && (
          <li>
            <a className={cn(link, tap)} href={`tel:${b.phone.replace(/\s/g, "")}`}>
              {b.phone}
            </a>
          </li>
        )}
        {b.links.map((l) => {
          const href = safeUrl(l.url);
          return href ? (
            <li key={l.id}>
              <a className={cn(link, tap)} href={href} rel="noopener noreferrer me">
                {l.label ? `${l.label}: ${prettyUrl(l.url)}` : prettyUrl(l.url)}
              </a>
            </li>
          ) : null;
        })}
      </ul>
      <div className="flex flex-wrap gap-3">
        {b.email && (
          <SiteButton href={`mailto:${b.email}`} primary>
            Email {firstName && firstName.length <= 14 ? firstName : "me"}
          </SiteButton>
        )}
        <SiteButton href={ctx.links.vcf}>Save contact</SiteButton>
      </div>
    </div>
  );
  if (layout === "simple") return ways;
  return (
    <div className="grid items-center gap-10 md:grid-cols-[minmax(0,26rem)_1fr] md:gap-16">
      {/* Owner CSS stops at this part (its @scope limit), and nothing inside reads a site variable. */}
      <div data-part="card" style={{ color: ctx.cardCaption }}>
        <BusinessCard
          name={b.name || ctx.username}
          headline={b.headline}
          host={ctx.card.host}
          qrSvg={ctx.card.qrSvg}
          details={ctx.card.details}
          look={ctx.profile.data.card}
          className="[&>p]:text-current"
        />
      </div>
      {ways}
    </div>
  );
}
