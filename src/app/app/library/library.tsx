"use client";

import { CheckIcon, Maximize2Icon, RefreshCwIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useLayoutEffect, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PartChoice, PartLayout, SitePart } from "@/lib/profile/library";
import { LOOK_VERSIONS, type LookChoice, type PaletteKey } from "@/lib/profile/looks";
import type { SectionKey } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import {
  applyLook,
  applyPartDesign,
  restorePreviousDesign,
  restoreSite,
  type ActionResult,
  type SiteChange,
} from "../actions";
import { groupFor } from "../editor/groups";
import { leaveLibraryChange } from "./library-change";
import { LiveFrame, type FrameSize } from "./live-frame";

export type LibraryLook = {
  recipe: string;
  name: string;
  blurb: string;
  /** What the owner has to add before this look can be used, or null when it is ready. */
  needs: string | null;
  first: LookChoice;
  palettes: { key: PaletteKey; bg: string; ink: string; accent: string }[];
};
export type LibraryPart = {
  key: SitePart;
  label: string;
  /** The layout on the site now, or null for a section that isn't on it. */
  now: string | null;
  layouts: (PartLayout & { sample: boolean })[];
};
export type LibraryPartGroup = { label: string; parts: LibraryPart[] };

type Shown = { title: string; src: string; use: () => void; inUse: boolean };

const UNDO_MS = 10_000;
/** How much of a page a look's card shows: the introduction and the start of the work. */
const LOOK: FrameSize = { width: 1280, height: 1000, phone: 620 };
/** Parts as tall as a screen, parts of a line or two, and the short sections between, which are drawn closer. */
const TALL: FrameSize = { width: 1280, height: 860, phone: 560 };
const LINE: FrameSize = { width: 1280, height: 480, phone: 300 };
const SHORT: FrameSize = { width: 1024, height: 520, phone: 440 };
const NOW: FrameSize = { width: 1280, height: 800, phone: 260 };
const SIZES: Partial<Record<SitePart, FrameSize>> = {
  hero: TALL,
  projects: TALL,
  experience: TALL,
  gallery: TALL,
  compare: TALL,
  video: TALL,
  header: LINE,
  footer: LINE,
};

const address = (query: Record<string, string | number>) =>
  `/preview/library?${new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]))}`;

/**
 * The library: finished looks, then every design of every part of the page, each drawn live on the owner's
 * site. Choosing one saves it at once and offers Undo.
 */
export function Library({
  looks,
  inUse,
  hasPrevious,
  sampleWork,
  groups,
  stamps,
  siteHref,
}: {
  looks: LibraryLook[];
  inUse: LookChoice | null;
  /** True when a look replaced a design the owner can go back to. */
  hasPrevious: boolean;
  /** True while looks are shown on sample work because the owner has added none. */
  sampleWork: boolean;
  groups: LibraryPartGroup[];
  stamps: { looks: string; parts: string; now: string; previous: string };
  siteHref: string;
}) {
  const router = useRouter();
  const wanted = useSearchParams().get("part");
  const parts = groups.flatMap((g) => g.parts);
  const part = parts.find((p) => p.key === wanted);
  const [large, setLarge] = useState<Shown | null>(null);
  // Next keeps this page in the background; it should not come back with the large view still open.
  useLayoutEffect(() => () => setLarge(null), []);
  const [busy, start] = useTransition();

  const change = (send: () => Promise<ActionResult<SiteChange>>, message: string, note?: ReactNode) =>
    start(async () => {
      const res = await send().catch(() => null);
      if (!res?.ok) {
        toast.error(res?.error ?? "Couldn't save that. Check your connection and try again.");
        return;
      }
      const { previous, ...now } = res.value;
      leaveLibraryChange(now);
      setLarge(null);
      router.refresh();
      toast.success(message, {
        description: note,
        duration: UNDO_MS,
        action: { label: "Undo", onClick: () => undo(previous) },
      });
    });

  const undo = (previous: SiteChange["previous"]) =>
    start(async () => {
      const res = await restoreSite(previous).catch(() => null);
      if (!res?.ok) {
        toast.error("Couldn't undo that. Your site is as it was after the change.");
        return;
      }
      leaveLibraryChange(res.value);
      router.refresh();
      toast.success("Put back");
    });

  const go = (key: string | null) =>
    window.history.replaceState(null, "", key ? `/app/library?part=${key}` : "/app/library");

  return (
    <>
      <Tabs
        value={part ? "parts" : "looks"}
        onValueChange={(v) => go(v === "parts" ? "hero" : null)}
        className="mt-6 gap-6"
      >
        <TabsList aria-label="Library" className="max-w-full flex-wrap group-data-horizontal/tabs:h-auto">
          <TabsTrigger value="looks" className="h-auto min-h-9 flex-auto px-3 whitespace-normal">
            Whole looks
          </TabsTrigger>
          <TabsTrigger value="parts" className="h-auto min-h-9 flex-auto px-3 whitespace-normal">
            Sections and widgets
          </TabsTrigger>
        </TabsList>

        <TabsContent value="looks">
          <YourSite looks={looks} inUse={inUse} src={address({ now: 1, v: stamps.now })} siteHref={siteHref} />
          {hasPrevious && (
            <PreviousDesign
              src={address({ previous: 1, v: stamps.previous })}
              busy={busy}
              onUse={() => change(restorePreviousDesign, "Your previous design is back")}
              onLarge={setLarge}
            />
          )}
          <h2 className="mt-10 text-title font-semibold">Ready-made looks</h2>
          <p className="mt-1 max-w-[42rem] text-small text-slate">
            A look sets the colours, fonts and layout of your whole site. Your words, pictures and section order stay.
            {sampleWork && " These use sample work until you add yours."}
          </p>
          <ul className="mt-5 grid gap-6 md:grid-cols-2">
            {looks.map((look) => (
              <li key={look.recipe} className="min-w-0">
                <LookCard
                  look={look}
                  inUse={inUse}
                  busy={busy}
                  stamp={stamps.looks}
                  onUse={(choice) => change(() => applyLook(choice), `${look.name} is now your site's look`)}
                  onLarge={setLarge}
                />
              </li>
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="parts">
          {part && (
            <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
              <PartPicker groups={groups} part={part} onPick={go} />
              <Designs
                key={part.key}
                part={part}
                busy={busy}
                stamp={stamps.parts}
                onUse={(choice, label, fill) =>
                  change(
                    () => applyPartDesign(choice),
                    part.now === null ? `${part.label} added to your site` : `${part.label}: ${label}`,
                    fill,
                  )
                }
                onLarge={setLarge}
              />
            </div>
          )}
        </TabsContent>
      </Tabs>
      <LargeView shown={large} busy={busy} onClose={() => setLarge(null)} />
    </>
  );
}

/** What the owner's site is wearing now, whether that is a ready-made look or a mix of their own. */
function YourSite({
  looks,
  inUse,
  src,
  siteHref,
}: {
  looks: LibraryLook[];
  inUse: LookChoice | null;
  src: string;
  siteHref: string;
}) {
  const look = looks.find((l) => l.recipe === inUse?.recipe);
  return (
    <section
      aria-labelledby="library-now"
      className="grid border border-ink bg-card ring-1 ring-ink sm:grid-cols-[15rem_minmax(0,1fr)]"
    >
      <div className="border-b border-rule sm:border-r sm:border-b-0">
        <LiveFrame src={src} size={NOW} />
      </div>
      <div className="flex flex-col justify-center gap-1 p-4 sm:px-6">
        <h2 id="library-now" className="flex items-center gap-1.5 text-small font-semibold">
          <CheckIcon className="size-4" aria-hidden />
          On your site now
        </h2>
        <p className="text-headline font-extrabold">{look ? `${look.name}, in ${inUse!.palette}` : "Your own mix"}</p>
        <p className="max-w-[40rem] text-small text-slate">
          {look
            ? look.blurb
            : "These are your own choices, so none of the looks below is marked. Choosing one replaces your mix, which is kept here so you can go back to it."}
        </p>
        <p className="flex flex-wrap gap-x-5 text-small font-semibold">
          <a href={siteHref} target="_blank" rel="noreferrer" className={textLink}>
            See your site
          </a>
          <Link href="/app/profile#group-site" className={textLink}>
            Change it in the editor
          </Link>
        </p>
      </div>
    </section>
  );
}

/** The design a look replaced, kept until another takes its place. */
function PreviousDesign({
  src,
  busy,
  onUse,
  onLarge,
}: {
  src: string;
  busy: boolean;
  onUse: () => void;
  onLarge: (shown: Shown) => void;
}) {
  const title = "Your previous design";
  return (
    <section
      aria-labelledby="library-previous"
      className="mt-4 grid border border-rule bg-card sm:grid-cols-[15rem_minmax(0,1fr)]"
    >
      <div className="border-b border-rule sm:border-r sm:border-b-0">
        <Enlarge label={title} onClick={() => onLarge({ title, src, use: onUse, inUse: false })}>
          <LiveFrame src={src} size={NOW} />
        </Enlarge>
      </div>
      <div className="flex flex-col items-start justify-center gap-3 p-4 sm:px-6">
        <div>
          <h2 id="library-previous" className="text-lead font-semibold">
            {title}
          </h2>
          <p className="max-w-[40rem] text-small text-slate">
            What your site wore before you chose a new look. Anything you&apos;ve written since stays.
          </p>
        </div>
        <Button variant="outline" onClick={onUse} disabled={busy}>
          Put it back
        </Button>
      </div>
    </section>
  );
}

const textLink = "inline-flex min-h-9 items-center underline hover:decoration-2";

function LookCard({
  look,
  inUse,
  busy,
  stamp,
  onUse,
  onLarge,
}: {
  look: LibraryLook;
  inUse: LookChoice | null;
  busy: boolean;
  stamp: string;
  onUse: (choice: LookChoice) => void;
  onLarge: (shown: Shown) => void;
}) {
  const mine = inUse?.recipe === look.recipe ? inUse : null;
  // Opens on the version the owner is using, if it is this look.
  const [choice, setChoice] = useState<LookChoice>(mine ?? look.first);
  const used = mine?.version === choice.version && mine.palette === choice.palette;
  const src = address({ ...choice, v: stamp });
  const use = () => onUse(choice);
  const tone = look.palettes.find((p) => p.key === choice.palette)?.bg;

  if (look.needs)
    return (
      <Card
        title={look.name}
        blurb={look.blurb}
        picture={
          <div className="grid min-h-40 place-items-center bg-mist p-8 text-center">
            <p className="max-w-[18rem] text-small">
              It needs {look.needs}.{" "}
              <Link
                href={look.recipe === "gallery" ? "/app/profile#group-projects" : "/app/profile#group-site"}
                className={cn(textLink, "font-semibold")}
              >
                Add one
              </Link>
            </p>
          </div>
        }
      />
    );
  return (
    <Card
      title={look.name}
      blurb={look.blurb}
      used={used}
      picture={
        <Enlarge label={look.name} onClick={() => onLarge({ title: look.name, src, use, inUse: used })}>
          <LiveFrame src={src} size={LOOK} tone={tone} />
        </Enlarge>
      }
    >
      <fieldset>
        <legend className="sr-only">{look.name} colours</legend>
        <div className="flex flex-wrap gap-2">
          {look.palettes.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={choice.palette === p.key}
              aria-label={`${look.name} in ${p.key}`}
              title={p.key[0]!.toUpperCase() + p.key.slice(1)}
              onClick={() => setChoice((c) => ({ ...c, palette: p.key }))}
              className="flex h-9 w-12 border border-rule-strong ring-offset-2 transition-shadow hover:ring-2 hover:ring-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-pressed:ring-2 aria-pressed:ring-ink"
            >
              <span className="flex-[2]" style={{ background: p.bg }} />
              <span className="flex-1" style={{ background: p.ink }} />
              <span className="flex-1" style={{ background: p.accent }} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={use}
          disabled={busy || used}
          aria-label={`${used ? "On your site" : "Use this look"}: ${look.name}`}
        >
          {used ? "On your site" : "Use this look"}
        </Button>
        <Button
          variant="outline"
          onClick={() => setChoice((c) => ({ ...c, version: (c.version + 1) % LOOK_VERSIONS }))}
          aria-label={`Another version of ${look.name}`}
        >
          <RefreshCwIcon
            data-icon="inline-start"
            aria-hidden
            className="transition-transform duration-300 ease-out-quint group-hover/button:rotate-90 motion-reduce:transition-none"
          />
          Another version
        </Button>
      </div>
    </Card>
  );
}

/** The parts of a page: a list beside the designs on a wide screen, one menu on a phone. */
function PartPicker({
  groups,
  part,
  onPick,
}: {
  groups: LibraryPartGroup[];
  part: LibraryPart;
  onPick: (key: string) => void;
}) {
  const id = useId();
  return (
    <>
      <div className="lg:hidden">
        <label htmlFor={id} className="text-small font-semibold">
          Show designs for
        </label>
        <select
          id={id}
          value={part.key}
          onChange={(e) => onPick(e.target.value)}
          className="mt-1.5 h-11 w-full border border-input bg-card px-3 text-body"
        >
          {groups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.parts.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <nav aria-label="Parts of your site" className="hidden self-start lg:block">
        {groups.map((g) => (
          <div key={g.label} className="mb-5">
            <h2 className="mb-1 text-caption text-slate">{g.label}</h2>
            <ul>
              {g.parts.map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    aria-current={p.key === part.key ? "true" : undefined}
                    onClick={() => onPick(p.key)}
                    className="w-full border-l-2 border-rule py-1.5 pl-3 text-left text-small transition-colors hover:border-ink hover:bg-mist focus-visible:outline-2 focus-visible:outline-ink aria-[current]:border-ink aria-[current]:font-semibold"
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}

/** What a design's button says: the visible words, which its full label starts with. */
const actionFor = (now: string | null, used: boolean) =>
  now === null ? "Add to your site" : used ? "On your site" : "Use this design";

function Designs({
  part,
  busy,
  stamp,
  onUse,
  onLarge,
}: {
  part: LibraryPart;
  busy: boolean;
  stamp: string;
  onUse: (choice: PartChoice, label: string, fill: ReactNode) => void;
  onLarge: (shown: Shown) => void;
}) {
  const isSection = !["hero", "header", "footer"].includes(part.key);
  const empty = isSection && part.layouts.every((l) => l.sample);
  return (
    <section aria-labelledby="library-part" className="min-w-0">
      <h2 id="library-part" className="text-title font-semibold">
        {part.label}
      </h2>
      <p className="mt-1 max-w-[42rem] text-small text-slate">
        {empty
          ? `Shown with sample content. ${part.now === null ? "It isn't on your site yet." : "It's on your site, but readers won't see it until you add your own."}`
          : part.now === null
            ? "It isn't on your site yet. Choosing a design adds it."
            : "In your site's colours and fonts."}{" "}
        {empty && (
          <Link href={`/app/profile#${groupFor(part.key as SectionKey)}`} className="font-semibold text-ink underline">
            Fill it in
          </Link>
        )}
      </p>
      <ul className="mt-5 grid gap-6 xl:grid-cols-2">
        {part.layouts.map((l) => {
          const choice: PartChoice = { part: part.key, layout: l.key };
          const used = part.now === l.key;
          const src = address({ ...choice, v: stamp });
          const title = `${part.label}, ${l.label}`;
          // Chosen on sample content: say what it needs before readers see it, and where to add that.
          const [group, ask] = isSection
            ? [groupFor(part.key as SectionKey), "Fill it in so readers see it"]
            : l.key === "strip"
              ? ["group-projects", "Add a project so readers see it"]
              : ["group-site", "Add your picture so readers see it"];
          const fill = l.sample && (
            <Link href={`/app/profile#${group}`} className="underline">
              {ask}
            </Link>
          );
          const use = () => onUse(choice, l.label, fill);
          return (
            <li key={l.key} className="min-w-0">
              <Card
                title={l.label}
                blurb={
                  l.sample && !empty
                    ? `${l.hint ?? ""} Shown with ${l.key === "strip" ? "sample work" : "a sample picture"}.`.trim()
                    : l.hint
                }
                used={used}
                picture={
                  <Enlarge label={title} onClick={() => onLarge({ title, src, use, inUse: used })}>
                    <LiveFrame src={src} size={SIZES[part.key] ?? SHORT} />
                  </Enlarge>
                }
              >
                <Button
                  variant={used ? "outline" : "default"}
                  className="self-start"
                  onClick={use}
                  disabled={busy || used}
                  aria-label={`${actionFor(part.now, used)}: ${title}`}
                >
                  {actionFor(part.now, used)}
                </Button>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Card({
  title,
  blurb,
  used = false,
  picture,
  children,
}: {
  title: string;
  blurb?: string;
  used?: boolean;
  picture: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article
      className={cn(
        "flex h-full flex-col border bg-card transition-colors",
        used ? "border-ink ring-1 ring-ink" : "border-rule hover:border-ink",
      )}
    >
      <div className="border-b border-rule">{picture}</div>
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-lead font-semibold">{title}</h3>
            {used && (
              <p className="flex items-center gap-1 text-small font-semibold">
                <CheckIcon className="size-4 self-center" aria-hidden />
                On your site
              </p>
            )}
          </div>
          {blurb && <p className="mt-0.5 text-small text-slate">{blurb}</p>}
        </div>
        {children && <div className="mt-auto flex flex-col gap-4">{children}</div>}
      </div>
    </article>
  );
}

/** A small page that opens at full size. */
function Enlarge({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <div className="group relative">
      {children}
      <button
        type="button"
        onClick={onClick}
        aria-label={`See ${label} full size`}
        className="absolute inset-0 flex cursor-zoom-in items-end justify-end p-3 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink"
      >
        <span className="grid size-9 place-items-center border border-white/30 bg-black text-white transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
          <Maximize2Icon className="size-4" aria-hidden />
        </span>
      </button>
    </div>
  );
}

/** One design as a working page, at a laptop's or a phone's width. */
function LargeView({ shown, busy, onClose }: { shown: Shown | null; busy: boolean; onClose: () => void }) {
  const [device, setDevice] = useState("desktop");
  return (
    <Dialog open={shown !== null} onOpenChange={(open) => !open && onClose()}>
      {shown && (
        <DialogContent
          showCloseButton={false}
          className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule px-3 py-2 sm:px-4">
            <DialogTitle className="mr-auto text-lead font-semibold">{shown.title}</DialogTitle>
            <ToggleGroup
              variant="outline"
              spacing={0}
              value={[device]}
              onValueChange={(v) => v[0] && setDevice(v[0])}
              aria-label="Screen size"
              className="max-md:hidden"
            >
              {[
                ["desktop", "Desktop"],
                ["phone", "Phone"],
              ].map(([key, text]) => (
                <ToggleGroupItem
                  key={key}
                  value={key!}
                  className="px-3 aria-pressed:bg-ink aria-pressed:text-background"
                >
                  {text}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button onClick={shown.use} disabled={busy || shown.inUse}>
              {shown.inUse ? "On your site" : "Use this"}
            </Button>
            <DialogClose className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Close">
              <XIcon />
            </DialogClose>
          </div>
          <div className="min-h-0 flex-1 bg-mist">
            <iframe
              src={shown.src}
              title={`${shown.title}, full size`}
              className={cn("mx-auto block size-full bg-white", device === "phone" && "md:w-[390px]")}
            />
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
