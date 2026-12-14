import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { store } from "@/lib/store";
import { LinksManager } from "./links-manager";
import { LinksSkeleton } from "../skeletons";

export const metadata = { title: "Private links · Corpfolio" };

export default function LinksPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-20 sm:px-6">
      <h1 className="text-display font-extrabold">Private links</h1>
      <p className="mt-2 max-w-[40rem] text-body text-slate">
        Make a separate link for each recruiter or client. You&apos;ll see when it&apos;s opened, and you can turn it
        off at any time. Use these instead of a password-protected portfolio: the reader just clicks.
      </p>
      <Suspense fallback={<LinksSkeleton />}>
        <Links />
      </Suspense>
    </main>
  );
}

async function Links() {
  const user = await requireUser();
  const profile = await store.getProfileByUser(user.id);
  if (!profile) redirect("/app");
  const links = await store.listShareLinks(user.id);
  return <LinksManager links={links} baseUrl={`${siteUrl()}/${profile.username}/s/`} />;
}
