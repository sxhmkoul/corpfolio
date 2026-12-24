import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { siteCard } from "@/components/site/card";
import { Site } from "@/components/site/site";
import { siteUrl } from "@/lib/config";
import { ownerCssFor, styledHref, wantsCssOff } from "@/lib/custom-css/serve";
import { CARD_IMAGE_SIZE, cardFront, cardVersion } from "@/lib/og/card-image";
import { getPublishedProfile } from "@/lib/profile/public";
import { shorten } from "@/lib/profile/format";
import { VIEW_KEYS, type ViewKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";

export async function generateMetadata({ params }: PageProps<"/[username]">): Promise<Metadata> {
  const { username } = await params;
  const p = await getPublishedProfile(username);
  if (!p) return { title: "Profile not found" };
  const b = p.data.basics;
  const title = b.headline ? `${b.name}: ${b.headline}` : b.name || username;
  // The preview image is the owner's card. Its address changes whenever the card does.
  const front = cardFront(p.data, { username: p.username, qrUrl: `${siteUrl()}/${p.username}` });
  const image = {
    url: `/${p.username}/card.png?v=${cardVersion(front)}`,
    ...CARD_IMAGE_SIZE,
    alt: `Business card of ${front.name}`,
  };
  const description = shorten(b.summary, 155) || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/${p.username}` },
    openGraph: { title, description, type: "profile", images: [image] },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}

export default function PublicProfilePage(props: PageProps<"/[username]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <PublicProfile {...props} />
    </Suspense>
  );
}

async function PublicProfile({ params, searchParams }: PageProps<"/[username]">) {
  const { username } = await params;
  const p = await getPublishedProfile(username);
  if (!p) notFound();

  const query = await searchParams;
  const requested = query.view;
  const cssOff = wantsCssOff(query);
  const view: ViewKey = VIEW_KEYS.includes(requested as ViewKey) ? (requested as ViewKey) : p.defaultView;

  const profile = visibleProfile(p.data, view);
  return (
    <Site
      theme={p.template}
      profile={profile}
      username={p.username}
      updatedAt={p.updatedAt}
      links={{ pdf: `/${p.username}/resume.pdf?view=${view}`, vcf: `/${p.username}/contact.vcf` }}
      card={await siteCard(profile.data, p.username, `${siteUrl()}/${p.username}`)}
      ownerCss={ownerCssFor(p.data, { cssOff })}
      cssOffHref={cssOff ? styledHref(`/${p.username}`, query) : undefined}
    />
  );
}
