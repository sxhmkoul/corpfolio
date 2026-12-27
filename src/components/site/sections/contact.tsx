import { ArrowUpRightIcon } from "lucide-react";
import { BusinessCard } from "@/components/business-card";
import { prettyUrl, safeUrl } from "@/lib/profile/format";
import { contactLinks } from "../contacts";
import { CopyButton } from "../copy-button";
import { fitStyle, fitWithin } from "../fit-name";
import type { SectionProps } from "../types";
import { cn } from "@/lib/utils";
import { display, link, prose, SiteButton, tap } from "../ui";

/**
 * The email address, or the name when there is none, as large as the page allows, over a row of every other way
 * to reach the owner.
 */
function LargeAddress({ ctx }: { ctx: SectionProps["ctx"] }) {
  const { email, name } = ctx.profile.data.basics;
  const lead = email || name || ctx.username;
  // An address may only break after its "@", never in the middle of a name.
  const [user, host] = email ? [email.slice(0, email.indexOf("@") + 1), email.slice(email.indexOf("@") + 1)] : [lead];
  const size = {
    ...fitStyle(lead),
    fontSize: "clamp(1.25rem, calc(96cqi / (var(--units) * var(--site-glyph))), 8rem)",
  };
  const words = (
    <>
      {user}
      {host && (
        <>
          <wbr />
          {host}
        </>
      )}
    </>
  );
  const ways = [
    ...contactLinks(ctx).filter((c) => c.href !== `mailto:${email}`),
    { href: ctx.links.pdf, text: "Résumé" },
    { href: ctx.links.vcf, text: "Save contact" },
  ];
  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <div className={cn(fitWithin, "flex flex-col items-start gap-6")}>
        {email ? (
          <a href={`mailto:${email}`} style={size} className={cn(display, "site-line site-address leading-[1.1]")}>
            {words}
          </a>
        ) : (
          <p style={size} className={cn(display, "leading-[1.1]")}>
            {words}
          </p>
        )}
        {email && <CopyButton text={email} label="Copy address" />}
      </div>
      <ul className="site-ways">
        {ways.map((w) => (
          <li key={w.href}>
            <a data-part="button" data-kind="way" href={w.href} rel={"rel" in w ? w.rel : undefined}>
              {w.text}
              <ArrowUpRightIcon aria-hidden className="size-5" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * card: the owner's business card, which turns over, beside the ways to reach them. simple: just the ways.
 * address: the email address set large.
 */
export function Contact({ ctx, layout }: SectionProps) {
  if (layout === "address") return <LargeAddress ctx={ctx} />;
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
