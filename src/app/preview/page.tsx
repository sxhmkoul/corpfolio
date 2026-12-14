import { connection } from "next/server";
import { Suspense } from "react";
import { ProfileTemplate } from "@/components/templates";
import { requireUser } from "@/lib/auth";
import { VIEW_KEYS, type ViewKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";
import { store } from "@/lib/store";

export const metadata = { title: "Preview · Corpfolio", robots: { index: false } };

/** The owner's own profile as a reader would see it, published or not. */
export default function PreviewPage(props: PageProps<"/preview">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Preview {...props} />
    </Suspense>
  );
}

async function Preview({ searchParams }: PageProps<"/preview">) {
  await connection();
  const user = await requireUser();
  const p = await store.getProfileByUser(user.id);
  if (!p) return <p className="p-8">Create your profile first.</p>;

  const requested = (await searchParams).view as ViewKey | undefined;
  const view = requested && VIEW_KEYS.includes(requested) ? requested : p.defaultView;

  return (
    <ProfileTemplate
      template={p.template}
      profile={visibleProfile(p.data, view)}
      username={p.username}
      updatedAt={p.updatedAt}
      links={{ pdf: `/app/resume.pdf?view=${view}`, vcf: `/app/contact.vcf` }}
    />
  );
}
