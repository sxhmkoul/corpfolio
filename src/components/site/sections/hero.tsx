import { prettyUrl, safeUrl, statusLabel, workSetup } from "@/lib/profile/format";
import type { SiteContext } from "../types";
import { display, link, muted, prose, SiteButton } from "../ui";

/** Always present: who this is, what they do, and the résumé and contact actions. */
export function Hero({ ctx }: { ctx: SiteContext }) {
  const b = ctx.profile.data.basics;
  const facts = [statusLabel(b), b.location, workSetup(b)].filter(Boolean);
  const contacts = [
    b.email ? { href: `mailto:${b.email}`, text: b.email } : null,
    b.phone ? { href: `tel:${b.phone.replace(/\s/g, "")}`, text: b.phone } : null,
    ...b.links.map((l) => {
      const href = safeUrl(l.url);
      return href ? { href, text: l.label || prettyUrl(l.url), me: true } : null;
    }),
  ].filter((c) => c !== null);

  return (
    <section
      id="top"
      aria-label="Introduction"
      data-section="hero"
      className="pt-[calc(var(--site-section-y)*0.875)] pb-(--site-section-y) sm:py-[calc(var(--site-section-y)*1.5)]"
    >
      <h1
        className={`${display} max-w-[18ch] text-(length:--site-hero-size) leading-(--site-hero-leading) text-balance`}
      >
        {b.name || ctx.username}
      </h1>
      {b.headline && (
        <p className="mt-5 max-w-[40ch] text-[clamp(1.25rem,2.4vw,1.6rem)] leading-snug text-balance">{b.headline}</p>
      )}
      {facts.length > 0 && (
        <ul className={`mt-6 flex flex-wrap gap-x-6 gap-y-1 text-[0.98rem] ${muted}`}>
          {facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      {b.summary && <p className={`mt-8 ${prose}`}>{b.summary}</p>}
      <div className="mt-10 flex flex-wrap gap-3">
        <SiteButton href={ctx.links.pdf} primary>
          Download résumé
        </SiteButton>
        <SiteButton href={ctx.links.vcf}>Save contact</SiteButton>
      </div>
      {contacts.length > 0 && (
        <ul aria-label="Contact" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.98rem]">
          {contacts.map((c) => (
            <li key={c.href}>
              <a className={link} href={c.href} rel={"me" in c ? "noopener noreferrer me" : undefined}>
                {c.text}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
