import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { customCssAllowed, displayHost, siteUrl } from "@/lib/config";
import { store } from "@/lib/store";
import { Editor } from "../editor/editor";
import { EditorSkeleton } from "../skeletons";

export const metadata = { title: "Your profile · Corpfolio" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <ProfileLoader />
    </Suspense>
  );
}

async function ProfileLoader() {
  const user = await requireUser();
  const profile = await store.getProfileByUser(user.id);
  if (!profile) redirect("/app");
  return (
    <Editor
      initial={profile.data}
      username={profile.username}
      host={displayHost()}
      publicUrl={`${siteUrl()}/${profile.username}`}
      defaultView={profile.defaultView}
      updatedAt={profile.updatedAt}
      published={profile.published}
      template={profile.template}
      customCssAllowed={customCssAllowed()}
    />
  );
}
