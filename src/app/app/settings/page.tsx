import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { displayHost, isSupabaseConfigured, siteUrl } from "@/lib/config";
import { store } from "@/lib/store";
import { SettingsForm } from "./settings-form";
import { SettingsSkeleton } from "../skeletons";

export const metadata = { title: "Settings · Corpfolio" };

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-20 sm:px-6">
      <h1 className="text-display font-extrabold">Settings</h1>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const user = await requireUser();
  const p = await store.getProfileByUser(user.id);
  if (!p) redirect("/app");
  return (
    <SettingsForm
      host={displayHost()}
      username={p.username}
      publicUrl={`${siteUrl()}/${p.username}`}
      email={user.email}
      canSignOut={isSupabaseConfigured()}
      defaultView={p.defaultView}
      published={p.published}
    />
  );
}
