import { prettyUrl, safeUrl } from "@/lib/profile/format";
import type { SiteContext } from "./types";

export type ContactLink = { href: string; text: string; rel?: string };

/** The ways to reach the owner that this reader may see, ready to print as links. */
export function contactLinks(ctx: SiteContext): ContactLink[] {
  const b = ctx.profile.data.basics;
  return [
    ...(b.email ? [{ href: `mailto:${b.email}`, text: b.email }] : []),
    ...(b.phone ? [{ href: `tel:${b.phone.replace(/\s/g, "")}`, text: b.phone }] : []),
    ...b.links.flatMap((l) => {
      const href = safeUrl(l.url);
      return href ? [{ href, text: l.label || prettyUrl(l.url), rel: "noopener noreferrer me" }] : [];
    }),
  ];
}

/** Where "Get in touch" goes: the contact section when it is on the page, else straight to email. */
export function contactHref(ctx: SiteContext): string | null {
  if (ctx.profile.sections.includes("contact")) return "#contact";
  const { email } = ctx.profile.data.basics;
  return email ? `mailto:${email}` : null;
}
