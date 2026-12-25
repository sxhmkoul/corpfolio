import { connection } from "next/server";
import { Suspense } from "react";
import { siteCard } from "@/components/site/card";
import { Site } from "@/components/site/site";
import { requireUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { ownerCssFor } from "@/lib/custom-css/serve";
import { parsePartChoice, partPreview, withSampleWork, type SitePart } from "@/lib/profile/library";
import { applyArrangement, canFill, chosenLook, parseChoice } from "@/lib/profile/looks";
import { previousOn } from "@/lib/profile/previous";
import type { ProfileData, TemplateKey } from "@/lib/profile/schema";
import { visibleProfile } from "@/lib/profile/views";
import { store } from "@/lib/store";

export const metadata = { title: "Library preview · Corpfolio", robots: { index: false } };

/** The owner's site as a library choice would make it. Nothing is saved: the choice is in the address. */
export default function LibraryPreviewPage(props: PageProps<"/preview/library">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <LibraryPreview {...props} />
    </Suspense>
  );
}

async function LibraryPreview({ searchParams }: PageProps<"/preview/library">) {
  await connection();
  const user = await requireUser();
  const p = await store.getProfileByUser(user.id);
  if (!p) return <p className="p-8">Create your profile first.</p>;

  const query = await searchParams;
  let shown: { data: ProfileData; template: TemplateKey; only?: SitePart } | undefined;
  const previous = query.previous
    ? previousOn(p.data.previousDesign, { look: { template: p.template, design: p.data.design }, site: p.data.site })
    : null;
  const part = parsePartChoice(query);
  const choice = parseChoice({ ...query, version: Number(query.version) });
  // The owner's site as it is, to compare the choices with.
  if (query.now) shown = { data: p.data, template: p.template };
  else if (previous)
    shown = {
      data: { ...p.data, design: previous.look.design, site: previous.site },
      template: previous.look.template,
    };
  else if (part) shown = { data: partPreview(p.data, part), template: p.template, only: part.part };
  else if (choice && canFill(p.data, choice.recipe)) {
    const { look, arrangement } = chosenLook(p.data, user.id, choice);
    const { data } = withSampleWork(p.data);
    shown = {
      data: { ...data, design: look.design, site: applyArrangement(data.site, arrangement) },
      template: look.template,
    };
  }
  if (!shown) return <p className="p-8">This design isn&apos;t in the library any more.</p>;

  const profile = visibleProfile(shown.data, p.defaultView);
  return (
    <Site
      theme={shown.template}
      profile={profile}
      username={p.username}
      updatedAt={p.updatedAt}
      links={{ pdf: `/app/resume.pdf?view=${p.defaultView}`, vcf: `/app/contact.vcf` }}
      card={await siteCard(profile.data, p.username, `${siteUrl()}/${p.username}`)}
      ownerCss={ownerCssFor(p.data, { cssOff: false })}
      only={shown.only}
    />
  );
}
