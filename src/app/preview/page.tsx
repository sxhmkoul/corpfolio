import { connection } from "next/server";
import { Suspense } from "react";
import { siteCard } from "@/components/site/card";
import { Site } from "@/components/site/site";
import { EditLayer } from "./edit-layer";
import { PreviewBridge } from "./preview-bridge";
import { siteUrl } from "@/lib/config";
import { ownerCssFor, styledHref, wantsCssOff } from "@/lib/custom-css/serve";
import { requireUser } from "@/lib/auth";
import { VIEW_KEYS, type ViewKey } from "@/lib/profile/schema";
import { sectionPreview } from "@/lib/profile/library";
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

  const query = await searchParams;
  const requested = query.view as ViewKey | undefined;
  const cssOff = wantsCssOff(query);
  const view = requested && VIEW_KEYS.includes(requested) ? requested : p.defaultView;

  // Sections the owner has just added or is looking at in the editor, shown before they are saved or filled in.
  const { data, samples } = sectionPreview(p.data, String(query.section ?? "").split(","));
  const profile = visibleProfile(data, view);
  return (
    <>
      <PreviewBridge />
      <Site
        still={query.edit === "1"}
        theme={p.template}
        profile={profile}
        samples={samples}
        username={p.username}
        updatedAt={p.updatedAt}
        links={{ pdf: `/app/resume.pdf?view=${view}`, vcf: `/app/contact.vcf` }}
        card={await siteCard(profile.data, p.username, `${siteUrl()}/${p.username}`)}
        ownerCss={ownerCssFor(p.data, { cssOff })}
        cssOffHref={cssOff ? styledHref("/preview", query) : undefined}
      />
      {query.edit === "1" && <EditLayer />}
    </>
  );
}
