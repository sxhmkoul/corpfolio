import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isBot } from "@/lib/bots";
import { REPEAT_OPEN_HEADER } from "@/lib/open-tracking";
import { isSupabaseConfigured, siteUrl } from "@/lib/config";
import { CARD_IMAGE_SIZE, cardFront, cardVersion } from "@/lib/og/card-image";
import { Suspense } from "react";
import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { siteCard } from "@/components/site/card";
import { ownerCssFor, styledHref, wantsCssOff } from "@/lib/custom-css/serve";
import { Site } from "@/components/site/site";
import { buttonVariants } from "@/components/ui/button";
import { resolveShareLink } from "@/lib/profile/public";
import { visibleProfile } from "@/lib/profile/views";
import { store } from "@/lib/store";

// Private links should never show up in search results.
const robots = { index: false, follow: false };

export async function generateMetadata({ params }: PageProps<"/[username]/s/[token]">): Promise<Metadata> {
  const { username, token } = await params;
  const result = await resolveShareLink(username, token);
  // A turned-off or expired link shows no card when it is pasted.
  if (result.status !== "ok") return { title: "Shared profile · Corpfolio", robots };
  const p = result.profile;
  const front = cardFront(p.data, { username: p.username, qrUrl: `${siteUrl()}/${p.username}/s/${token}` });
  const title = p.data.basics.headline ? `${front.name}: ${p.data.basics.headline}` : front.name;
  const image = {
    url: `/${p.username}/s/${token}/card.png?v=${cardVersion(front)}`,
    ...CARD_IMAGE_SIZE,
    alt: `Business card of ${front.name}`,
  };
  return {
    title,
    robots,
    openGraph: { title, type: "profile", images: [image] },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}

export default function SharedProfilePage(props: PageProps<"/[username]/s/[token]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <SharedProfile {...props} />
    </Suspense>
  );
}

async function SharedProfile({ params, searchParams }: PageProps<"/[username]/s/[token]">) {
  await connection();
  const { username, token } = await params;
  const result = await resolveShareLink(username, token);

  if (result.status === "missing") notFound();
  if (result.status !== "ok") {
    const name = result.profile.data.basics.name || result.profile.username;
    const publicHref = `/${result.profile.username}`;
    return (
      <StatusPage
        title={result.status === "revoked" ? "This link has been turned off" : "This link has expired"}
        action={
          result.profile.published ? (
            <Link href={publicHref} className={buttonVariants({ size: "lg" })}>
              See their public page
            </Link>
          ) : null
        }
      >
        <p>{name} sent you a private link that no longer works. Ask them for a new one.</p>
      </StatusPage>
    );
  }

  const { profile, link } = result;
  // Previews by link-preview bots, and the owner checking their own link, are not opens.
  // (In local mode everyone is the owner, so the owner check only applies with real accounts.)
  // Reloads within 30 minutes from the same browser count once (see proxy.ts).
  const viewer = isSupabaseConfigured() ? await getCurrentUser() : null;
  const h = await headers();
  if (!isBot(h.get("user-agent")) && !h.get(REPEAT_OPEN_HEADER) && viewer?.id !== profile.userId) {
    await store.recordOpen(link.id);
  }

  const visible = visibleProfile(profile.data, link.view, { showConfidential: link.showConfidential });
  const query = await searchParams;
  const cssOff = wantsCssOff(query);
  return (
    <Site
      theme={profile.template}
      profile={visible}
      card={await siteCard(visible.data, profile.username, `${siteUrl()}/${profile.username}/s/${link.token}`)}
      username={profile.username}
      updatedAt={profile.updatedAt}
      links={{
        pdf: `/${profile.username}/s/${link.token}/resume.pdf`,
        vcf: `/${profile.username}/contact.vcf?t=${link.token}`,
      }}
      recipientNote="Shared with you privately. The sender can see that this link was opened, but not who you are."
      ownerCss={ownerCssFor(profile.data, { cssOff })}
      cssOffHref={cssOff ? styledHref(`/${profile.username}/s/${link.token}`, query) : undefined}
    />
  );
}
