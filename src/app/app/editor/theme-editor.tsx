"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDownIcon, ShuffleIcon } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FONT_PAIRINGS } from "@/components/site/font-pairings";
import { siteFontClasses } from "@/components/site/site-fonts";
import { contrastIssues, fixColor, resolveTheme } from "@/components/site/themes";
import { newsreader, plexCondensed, syne } from "@/lib/fonts";
import {
  FONT_PAIRING_KEYS,
  HEADING_WEIGHTS,
  TEMPLATE_INFO,
  TEMPLATE_KEYS,
  designSchema,
  type HeadingWeight,
  type ProfileData,
  type SiteDesign,
  type TemplateKey,
} from "@/lib/profile/schema";
import { PALETTES, type PaletteKey } from "@/lib/profile/looks";
import { ARTWORKS, keysOf } from "@/lib/profile/site-options";
import type { StoredSite } from "@/lib/profile/previous";
import { designReset, themeSwitch, type SiteLook } from "@/lib/profile/site-look";
import { cn } from "@/lib/utils";
import { chooseTheme, resetDesign, restoreSiteLook, saveSiteDesign, wearLook } from "../actions";
import { useLeaveGuard } from "./use-leave-guard";

/** The page half of a finished look, which has its own save: how to take it back, and put it on again. */
type Page = { undo: () => void; redo: () => void };

type Status = "idle" | "saving" | "saved" | "error";

const UNDO_MS = 8000;
const COLOR_DEBOUNCE_MS = 400;
const NO_CHANGES = designSchema.parse({});
const PALETTE_KEYS = Object.keys(PALETTES) as PaletteKey[];

const option =
  "border border-rule bg-card text-ink transition-colors hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink";
const tile =
  "overflow-hidden border border-rule transition-shadow hover:ring-1 hover:ring-rule-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-pressed:border-ink aria-pressed:ring-2 aria-pressed:ring-ink";
const segment = "px-3 aria-pressed:bg-ink aria-pressed:text-background";

const SWATCHES = Object.fromEntries(
  TEMPLATE_KEYS.map((t) => {
    const v = resolveTheme(t, NO_CHANGES).vars as Record<string, string>;
    return [t, { bg: v["--site-bg"]!, ink: v["--site-ink"]!, font: v["--site-display"]! }];
  }),
) as Record<TemplateKey, { bg: string; ink: string; font: string }>;

/**
 * The site's look: starter theme, then the owner's changes to it. Changes show at once and save on their own.
 * Switching theme, resetting and Undo cancel any colour change still waiting to be sent, so a late save can't
 * put back what they cleared. A failed save returns the controls to the last look the server confirmed. Every
 * response records what the server now holds, even when a newer change has already replaced it on screen.
 */
export function ThemeEditor({
  look,
  onLook,
  onTry,
  art,
  onArt,
}: {
  look: SiteLook;
  onLook: (look: SiteLook) => void;
  /** Rearranges the page in a new finished look and returns it, to be saved here with the theme. */
  onTry: () => { name: string } & StoredSite & Page;
  /** The site's sculpture, saved with the page. */
  art: ProfileData["site"]["art"];
  onArt: (art: ProfileData["site"]["art"]) => void;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [, start] = useTransition();
  useLeaveGuard(status === "saving");
  /** The look on screen, updated at once, so a delayed callback never works from an old render. */
  const current = useRef(look);
  const stored = useRef(look);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<SiteDesign | null>(null);
  /** Counts changes, so only the newest save may say "Saved" or roll the controls back. */
  const latest = useRef(0);
  /** Counts switches, resets and Undos, so an older one can't offer its Undo after a newer one. */
  const latestReplace = useRef(0);

  const show = (next: SiteLook) => {
    current.current = next;
    onLook(next);
  };

  const cancelPending = () => {
    clearTimeout(timer.current);
    pending.current = null;
    return ++latest.current;
  };

  const failed = (message: string) => {
    show(stored.current);
    setStatus("error");
    toast.error(message);
  };

  const changeDesign = (design: SiteDesign, delay = 0) => {
    show({ template: current.current.template, design });
    setStatus("saving");
    pending.current = design;
    const n = ++latest.current;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      pending.current = null;
      start(async () => {
        const res = await saveSiteDesign(design).catch(() => null);
        // The server applied the design to the theme it holds, which is the old one if a switch just failed.
        if (res?.ok) stored.current = { template: stored.current.template, design };
        if (n !== latest.current) return;
        if (res?.ok) {
          show(stored.current);
          setStatus("saved");
        } else failed(res && !res.ok ? res.error : "Couldn't save your theme. Check your connection and try again.");
      });
    }, delay);
  };

  const undo = (previous: SiteLook, page?: Page) => {
    const n = cancelPending();
    latestReplace.current++;
    show(previous);
    page?.undo();
    setStatus("saving");
    start(async () => {
      const res = await restoreSiteLook(previous).catch(() => null);
      const message = "Couldn't undo that. Your theme is as it was after the change.";
      if (res?.ok) stored.current = previous;
      if (n !== latest.current) {
        if (!res?.ok) toast.error(message);
        return;
      }
      if (!res?.ok) {
        page?.redo();
        return failed(message);
      }
      setStatus("saved");
      toast.success("Put back");
    });
  };

  const replaceLook = (next: SiteLook, store: () => ReturnType<typeof resetDesign>, message: string, page?: Page) => {
    const n = cancelPending();
    const r = ++latestReplace.current;
    show(next);
    setStatus("saving");
    start(async () => {
      const res = await store().catch(() => null);
      const newest = n === latest.current;
      if (!res?.ok) {
        const reason = res && !res.ok ? res.error : "Couldn't change your theme. Try again.";
        if (newest) {
          page?.undo();
          failed(reason);
        } else toast.error(reason);
        return;
      }
      const { previous, ...saved } = res.value;
      stored.current = saved;
      if (newest) {
        show(saved);
        setStatus("saved");
      }
      if (r === latestReplace.current)
        toast.success(message, { duration: UNDO_MS, action: { label: "Undo", onClick: () => undo(previous, page) } });
    });
  };

  const switchTheme = (template: TemplateKey) => {
    if (template === current.current.template) return;
    const changed = Object.keys(current.current.design.colors).length > 0 || current.current.design.font;
    const next = themeSwitch(current.current.design, template);
    replaceLook(
      next,
      () => chooseTheme(template),
      changed
        ? `Theme changed to ${TEMPLATE_INFO[template].name}. Colours and font reset.`
        : `Theme changed to ${TEMPLATE_INFO[template].name}`,
    );
  };

  const tryLook = () => {
    const previous = current.current;
    const { name, look: next, site, ...page } = onTry();
    const store = async () => {
      const res = await wearLook({ look: next, site });
      return res.ok ? { ...res, value: { ...res.value.look, previous } } : res;
    };
    replaceLook(next, store, `New look: ${name}`, page);
  };

  const resetAll = () => replaceLook(designReset(current.current.template), () => resetDesign(), "Theme reset");

  useEffect(
    () => () => {
      // Leaving for another page: send a colour still waiting, once. The editor may be kept and shown again.
      clearTimeout(timer.current);
      const design = pending.current;
      pending.current = null;
      if (!design) return;
      saveSiteDesign(design).then(
        (res) => {
          if (res.ok) stored.current = { template: stored.current.template, design };
          setStatus(res.ok ? "saved" : "error");
        },
        () => setStatus("error"),
      );
    },
    [],
  );

  const { template, design } = look;
  const resolved = resolveTheme(template, design).vars as Record<string, string>;
  const colors = { bg: resolved["--site-bg"]!, ink: resolved["--site-ink"]!, accent: resolved["--site-accent"]! };
  const issues = contrastIssues(colors);
  const customised = JSON.stringify(design) !== JSON.stringify(NO_CHANGES);

  const setColor = (part: keyof typeof colors, value: string) =>
    changeDesign({ ...design, colors: { ...design.colors, [part]: value } }, COLOR_DEBOUNCE_MS);
  const fix = (part: "ink" | "accent") =>
    changeDesign({
      ...design,
      colors: { ...design.colors, [part]: fixColor(colors.bg, colors[part], part === "ink" ? 4.5 : 3) },
    });

  return (
    <div
      className={cn("flex flex-col gap-6", newsreader.variable, syne.variable, plexCondensed.variable, siteFontClasses)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={tryLook}>
          <ShuffleIcon data-icon="inline-start" aria-hidden />
          Try another look
        </Button>
        <Link href="/app/library" className={buttonVariants({ variant: "outline" })}>
          Browse the library
        </Link>
        <p className="ml-auto text-small text-slate" role="status" aria-live="polite">
          {status === "saving" && "Saving…"}
          {status === "saved" && "Saved"}
          {status === "error" && <span className="text-danger">Couldn&apos;t save</span>}
        </p>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-2 text-small font-semibold">Colours</legend>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {PALETTE_KEYS.map((key) => {
            const p = PALETTES[key];
            const name = key[0]!.toUpperCase() + key.slice(1);
            return (
              <button
                key={key}
                type="button"
                title={name}
                aria-label={`${name} colours`}
                aria-pressed={p.bg === colors.bg && p.ink === colors.ink && p.accent === colors.accent}
                onClick={() => changeDesign({ ...design, colors: { ...p } })}
                className={cn(tile, "flex h-11 flex-col justify-end")}
                style={{ background: p.bg, color: p.ink }}
              >
                <span aria-hidden className="grid flex-1 place-items-center text-caption leading-none font-bold">
                  Aa
                </span>
                <span aria-hidden className="block h-2.5" style={{ background: p.accent }} />
              </button>
            );
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {(
            [
              ["bg", "Background"],
              ["ink", "Text"],
              ["accent", "Accent"],
            ] as const
          ).map(([part, label]) => (
            <label
              key={part}
              className={cn(
                option,
                "relative flex min-h-12 cursor-pointer items-center gap-3 px-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
              )}
            >
              <span className="block size-6 shrink-0 border border-black/15" style={{ background: colors[part] }} />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="text-small font-semibold">{label}</span>
                <span className="text-caption text-slate uppercase">{colors[part]}</span>
              </span>
              <input
                type="color"
                value={colors[part]}
                aria-label={`${label} colour`}
                onChange={(e) => setColor(part, e.target.value)}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
          ))}
        </div>
        {issues.map((issue) => (
          <p key={issue.part} className="flex flex-wrap items-center gap-x-3 gap-y-2 text-small" role="status">
            <span>
              {issue.message}. It reads at {issue.ratio.toFixed(1)}:1; {issue.part === "ink" ? "4.5" : "3"}:1 is the
              minimum for easy reading.
            </span>
            <Button variant="outline" size="sm" onClick={() => fix(issue.part)}>
              Fix it
            </Button>
          </p>
        ))}
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-small font-semibold">Sculpture</legend>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9">
          <button
            type="button"
            aria-pressed={art === "none"}
            onClick={() => onArt("none")}
            className={cn(tile, "grid aspect-square place-items-center bg-card text-caption font-semibold")}
          >
            None
          </button>
          {keysOf(ARTWORKS).map((key) => (
            <button
              key={key}
              type="button"
              title={ARTWORKS[key]}
              aria-label={ARTWORKS[key]}
              aria-pressed={art === key}
              onClick={() => onArt(key)}
              className={cn(tile, "aspect-square bg-black")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a 3 KB file of our own */}
              <img src={`/art/${key}-thumb.webp`} alt="" width={120} height={120} className="size-full object-cover" />
            </button>
          ))}
        </div>
        <p className="mt-2 text-caption text-slate">
          Lit in your colours. It stands behind your name, and on the cover of any project without a picture.
        </p>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-small font-semibold">Fonts</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            type="button"
            aria-pressed={!design.font}
            onClick={() => changeDesign({ ...design, font: undefined })}
            className={cn(option, "flex flex-col items-start gap-1 px-3 py-2.5 text-left")}
          >
            <span className="text-title leading-none" style={{ fontFamily: SWATCHES[template].font }}>
              Aa
            </span>
            <span className="text-small">{TEMPLATE_INFO[template].name}&apos;s own</span>
          </button>
          {FONT_PAIRING_KEYS.map((key) => {
            const pairing = FONT_PAIRINGS[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={design.font === key}
                onClick={() => changeDesign({ ...design, font: key })}
                className={cn(option, "flex flex-col items-start gap-1 px-3 py-2.5 text-left")}
              >
                <span className="text-title leading-none" style={{ fontFamily: `var(${pairing.display})` }}>
                  Aa
                </span>
                <span className="text-small" style={{ fontFamily: `var(${pairing.body})` }}>
                  {pairing.name}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <details className="group/more border border-rule">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-3 text-small font-semibold transition-colors hover:bg-ink/[0.03] [&::-webkit-details-marker]:hidden">
          Theme, corners and spacing
          <ChevronDownIcon
            aria-hidden
            className="size-4 text-slate transition-transform duration-200 ease-out-quint group-open/more:rotate-180"
          />
        </summary>
        <div className="flex flex-col gap-6 border-t border-rule p-3">
          <fieldset className="min-w-0">
            <legend className="text-small font-semibold">Theme</legend>
            <p className="mt-0.5 text-caption text-slate">
              Where your site starts. Another one puts its own colours and font on.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {TEMPLATE_KEYS.map((t) => {
                const s = SWATCHES[t];
                const selected = template === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => switchTheme(t)}
                    className={cn(tile, "bg-card text-left")}
                  >
                    <span
                      className="flex h-14 items-end px-3 pb-2 text-hero leading-none"
                      style={{ background: s.bg, color: s.ink, fontFamily: s.font }}
                      aria-hidden
                    >
                      Aa
                    </span>
                    <span className="block p-3">
                      <span className="block text-small font-semibold">
                        {TEMPLATE_INFO[t].name}
                        {selected && <span className="font-normal text-slate">, in use</span>}
                      </span>
                      <span className="mt-0.5 block text-caption text-slate">{TEMPLATE_INFO[t].blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <Choice
              label="Corners"
              value={design.corners}
              options={[
                ["square", "Square"],
                ["soft", "Soft"],
              ]}
              onChange={(corners) => changeDesign({ ...design, corners: corners as SiteDesign["corners"] })}
            />
            <Choice
              label="Spacing"
              value={design.density}
              options={[
                ["airy", "Airy"],
                ["compact", "Compact"],
              ]}
              onChange={(density) => changeDesign({ ...design, density: density as SiteDesign["density"] })}
            />
            <Choice
              className="sm:col-span-2"
              label="Heading weight"
              value={design.headingWeight ?? "theme"}
              options={[
                ["theme", "Theme's"],
                ...HEADING_WEIGHTS.map((w) => [w, w[0]!.toUpperCase() + w.slice(1)] as const),
              ]}
              onChange={(w) =>
                changeDesign({ ...design, headingWeight: w === "theme" ? undefined : (w as HeadingWeight) })
              }
            />
          </div>
          <Button variant="outline" size="sm" className="self-start" onClick={resetAll} disabled={!customised}>
            Reset to theme
          </Button>
        </div>
      </details>
    </div>
  );
}

function Choice({
  className,
  label,
  value,
  options,
  onChange,
}: {
  className?: string;
  label: string;
  value: string;
  options: ReadonlyArray<readonly [string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2", className)}>
      <legend className="mb-1 text-small font-semibold">{label}</legend>
      <ToggleGroup
        variant="outline"
        spacing={0}
        value={[value]}
        aria-label={label}
        onValueChange={(next) => next[0] && onChange(next[0])}
        className="flex-wrap"
      >
        {options.map(([key, text]) => (
          <ToggleGroupItem key={key} value={key} className={segment}>
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </fieldset>
  );
}
