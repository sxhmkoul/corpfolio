import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isBot } from "@/lib/bots";
import { REPEAT_OPEN_HEADER } from "@/lib/open-tracking";
import { isSupabaseConfigured } from "@/lib/config";
import { Suspense } from "react";
import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { ProfileTemplate } from "@/components/templates";
import { buttonVariants } from "@/components/ui/button";
import { resolveShareLink } from "@/lib/profile/public";
import { visibleProfile } from "@/lib/profile/views";
import { store } from "@/lib/store";

export const metadata: Metadata = {
  title: "Shared profile · Corpfolio",
  // Private links should never show up in search results.
  robots: { index: false, follow: false },
};

export default function SharedProfilePage(props: PageProps<"/[username]/s/[token]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <SharedProfile {...props} />
    </Suspense>
  );
}

async function SharedProfile({ params }: PageProps<"/[username]/s/[token]">) {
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

  return (
    <ProfileTemplate
      template={profile.template}
      profile={visibleProfile(profile.data, link.view, { showConfidential: link.showConfidential })}
      username={profile.username}
      updatedAt={profile.updatedAt}
      links={{
        pdf: `/${profile.username}/s/${link.token}/resume.pdf`,
        vcf: `/${profile.username}/contact.vcf?t=${link.token}`,
      }}
      recipientNote="Shared with you privately. The sender can see that this link was opened, but not who you are."
    />
  );
}
