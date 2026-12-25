import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { layoutNow, PART_GROUPS, withSample, withSampleWork } from "@/lib/profile/library";
import { canFill, choiceInUse, firstChoice, PALETTES, RECIPES } from "@/lib/profile/looks";
import { previousOn } from "@/lib/profile/previous";
import type { ProfileData } from "@/lib/profile/schema";
import { STYLE_OPTIONS } from "@/lib/profile/site-options";
import { store } from "@/lib/store";
import { LibrarySkeleton } from "../skeletons";
import { Library, type LibraryLook, type LibraryPartGroup } from "./library";

export const metadata = { title: "Library · Corpfolio" };

export default function LibraryPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6">
      <h1 className="text-display font-extrabold">Library</h1>
      <p className="mt-2 max-w-[42rem] text-body text-slate">
        Every look and section design, shown on your own site. Nothing changes until you choose one, and you can undo
        it.
      </p>
      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryLoader />
      </Suspense>
    </main>
  );
}

/** Changes when a preview would, so frames reload for new content but not because a design was chosen. */
const stamp = (value: unknown) => createHash("sha1").update(JSON.stringify(value)).digest("base64url").slice(0, 10);

function stamps({ design, site, previousDesign, retiredMedia, ...content }: ProfileData, template: string) {
  void retiredMedia;
  const sections = site.sections.map(({ key, title, image }) => ({ key, title, image }));
  const hero = site.hero.image;
  const styles = site.sections.map((s) => [s.key, ...STYLE_OPTIONS.map((o) => s[o])]);
  return {
    now: stamp([content, template, design, site]),
    previous: stamp([content, previousDesign, sections, hero]),
    looks: stamp([content, hero, sections, site.sections.map((s) => s.hidden)]),
    parts: stamp([content, hero, sections, template, design, site.hero.surface, site.hero.space, styles]),
  };
}

async function LibraryLoader() {
  const user = await requireUser();
  const p = await store.getProfileByUser(user.id);
  if (!p) redirect("/app");

  const looks = Object.entries(RECIPES).map(([key, r]): LibraryLook => {
    const ready = canFill(p.data, key);
    return {
      recipe: key,
      name: r.name,
      blurb: r.blurb,
      needs: ready ? null : (r.needs ?? null),
      first: firstChoice(user.id, key),
      palettes: r.palettes.map((k) => ({ key: k, ...PALETTES[k] })),
    };
  });
  const groups = PART_GROUPS.map((g): LibraryPartGroup => ({
    label: g.label,
    parts: g.parts.map((part) => ({
      ...part,
      now: layoutNow(p.data.site, part.key),
      layouts: part.layouts.map((l) => ({
        ...l,
        sample: withSample(p.data, { part: part.key, layout: l.key }).sample,
      })),
    })),
  }));
  const look = { template: p.template, design: p.data.design };
  return (
    <Library
      hasPrevious={previousOn(p.data.previousDesign, { look, site: p.data.site }) !== null}
      // Looks an owner can't use yet go last.
      looks={looks.sort((a, b) => Number(Boolean(a.needs)) - Number(Boolean(b.needs)))}
      inUse={choiceInUse(p.data, user.id, look)}
      sampleWork={withSampleWork(p.data).sample}
      groups={groups}
      stamps={stamps(p.data, p.template)}
      siteHref={p.published ? `/${p.username}` : "/preview"}
    />
  );
}
