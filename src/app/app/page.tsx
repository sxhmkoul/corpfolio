import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { displayHost } from "@/lib/config";
import { importReader } from "@/lib/import";
import { isSetupComplete } from "@/lib/profile/progress";
import { store } from "@/lib/store";
import { Onboarding } from "./onboarding";
import { PageSkeleton } from "./skeletons";

export const metadata = { title: "Corpfolio" };

/**
 * Where a signed-in visit lands: choose a link, then the rest of setup, then finish the
 * profile, then Private links, which is what returning users come back for.
 */
export default function AppHome() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Route />
    </Suspense>
  );
}

async function Route() {
  const user = await requireUser();
  const profile = await store.getProfileByUser(user.id);
  if (!profile) return <Onboarding host={displayHost()} canImport={importReader() !== null} />;
  if (profile.data.setupStep !== "done") redirect("/app/setup");
  redirect(isSetupComplete(profile.data, profile.published) ? "/app/links" : "/app/profile");
}
