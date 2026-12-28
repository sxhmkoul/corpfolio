import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { importReader, READERS } from "@/lib/import";
import { store } from "@/lib/store";
import { PageSkeleton } from "../skeletons";
import { ImportStep } from "./import-step";
import { WorkStep } from "./work-step";

export const metadata = { title: "Set up your site · Corpfolio" };

/**
 * Setup after the address: import a PDF, then add work. Each visit resumes at the unfinished step. While no
 * service can read a PDF, the import step is passed over and work comes straight after the address.
 */
export default function SetupPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Step />
    </Suspense>
  );
}

async function Step() {
  const user = await requireUser();
  const profile = await store.getProfileByUser(user.id);
  if (!profile) redirect("/app");
  const { setupStep } = profile.data;
  if (setupStep === "done") redirect("/app/profile");
  const reader = importReader();
  if (setupStep === "import" && reader) return <ImportStep reader={READERS[reader]} />;
  return <WorkStep canImport={reader !== null} />;
}
