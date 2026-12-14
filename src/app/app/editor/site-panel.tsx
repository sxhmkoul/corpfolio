"use client";

import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, PlusIcon } from "lucide-react";
import { useId, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { newsreader, plexCondensed, syne } from "@/lib/fonts";
import {
  LAYOUT_LABELS,
  SECTION_LABELS,
  SECTION_LAYOUTS,
  TEMPLATE_INFO,
  TEMPLATE_KEYS,
  type ProfileData,
  type SectionKey,
  type TemplateKey,
} from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { updateSettings } from "../actions";
import { addSection, moveSection } from "./site-order";

type Sections = ProfileData["site"]["sections"];

/** A taste of each theme, set in its own face and colours. */
const SWATCH: Record<TemplateKey, { bg: string; fg: string; font: string }> = {
  minimal: { bg: "#F7F8F6", fg: "#1C2229", font: "var(--font-minimal)" },
  studio: { bg: "#0F3D33", fg: "#EAF0EC", font: "var(--font-studio)" },
  ledger: { bg: "#FFFFFF", fg: "#16202C", font: "var(--font-ledger)" },
};

/**
 * The Site panel: the theme, and the sections between the fixed header and hero and the fixed
 * footer, in order, each with its layout. Reordering uses buttons, which work by touch and
 * keyboard alike (KTD10).
 */
export function SitePanel({
  sections,
  onChange,
  theme,
  onThemeChange,
}: {
  sections: Sections;
  onChange: (sections: Sections) => void;
  theme: TemplateKey;
  onThemeChange: (theme: TemplateKey) => void;
}) {
  const [, start] = useTransition();
  const shown = sections.filter((s) => !s.hidden);
  const hidden = sections.filter((s) => s.hidden);
  const set = (key: SectionKey, patch: Partial<Sections[number]>) =>
    onChange(sections.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  const chooseTheme = (t: TemplateKey) => {
    if (t === theme) return;
    const before = theme;
    onThemeChange(t);
    start(async () => {
      const res = await updateSettings({ template: t }).catch(() => null);
      if (res?.ok) toast.success(`Theme changed to ${TEMPLATE_INFO[t].name}`);
      else {
        onThemeChange(before);
        toast.error(res && !res.ok ? res.error : "Couldn't change the theme. Check your connection and try again.");
      }
    });
  };

  return (
    <div className={cn("flex flex-col gap-8", newsreader.variable, syne.variable, plexCondensed.variable)}>
      <fieldset>
        <legend className="text-small font-semibold">Theme</legend>
        <p className="mt-0.5 text-caption text-slate">
          Colours and type for the whole site. Your content stays the same.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {TEMPLATE_KEYS.map((t) => {
            const s = SWATCH[t];
            const selected = theme === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseTheme(t)}
                className={cn(
                  "overflow-hidden border-2 bg-card text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  selected ? "border-ink" : "border-rule hover:border-rule-strong",
                )}
              >
                <span
                  className="flex h-16 items-end px-3 pb-2 text-hero leading-none"
                  style={{ background: s.bg, color: s.fg, fontFamily: s.font }}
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

      <div>
        <h3 className="text-small font-semibold">Sections</h3>
        <p className="mt-0.5 text-caption text-slate">
          In the order readers see them. Sections with nothing in them yet stay off your site.
        </p>
        <ol className="mt-3 flex flex-col border border-rule bg-background">
          <FixedRow label="Header and introduction" />
          {shown.map((s, i) => (
            <SectionRow
              key={s.key}
              section={s}
              first={i === 0}
              last={i === shown.length - 1}
              onMove={(d) => onChange(moveSection(sections, s.key, d))}
              onHide={() => set(s.key, { hidden: true })}
              onLayout={(layout) => set(s.key, { layout: layout as Sections[number]["layout"] })}
            />
          ))}
          <FixedRow label="Footer" />
        </ol>
      </div>

      {hidden.length > 0 && (
        <div>
          <h3 className="text-small font-semibold">Add a section</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {hidden.map((s) => (
              <li key={s.key}>
                <Button variant="outline" size="sm" onClick={() => onChange(addSection(sections, s.key))}>
                  <PlusIcon data-icon="inline-start" aria-hidden />
                  {SECTION_LABELS[s.key]}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FixedRow({ label }: { label: string }) {
  return (
    <li className="flex min-h-12 items-center justify-between gap-3 border-b border-rule bg-mist px-3 py-2 text-small last:border-b-0">
      <span className="text-slate">{label}</span>
      <span className="text-caption text-slate">Always shown</span>
    </li>
  );
}

function SectionRow({
  section,
  first,
  last,
  onMove,
  onHide,
  onLayout,
}: {
  section: Sections[number];
  first: boolean;
  last: boolean;
  onMove: (d: -1 | 1) => void;
  onHide: () => void;
  onLayout: (layout: string) => void;
}) {
  const id = useId();
  const label = SECTION_LABELS[section.key];
  const layouts = SECTION_LAYOUTS[section.key] as readonly string[];
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule px-3 py-2">
      <span className="mr-auto min-w-0 text-small font-semibold">{label}</span>
      <label htmlFor={id} className="sr-only">
        Layout for {label}
      </label>
      <select
        id={id}
        value={section.layout}
        onChange={(e) => onLayout(e.target.value)}
        className="h-8 border border-input bg-card px-2 text-small"
      >
        {layouts.map((l) => (
          <option key={l} value={l}>
            {LAYOUT_LABELS[l] ?? l}
          </option>
        ))}
      </select>
      <span className="flex">
        <Button variant="ghost" size="icon" aria-label={`Move ${label} up`} disabled={first} onClick={() => onMove(-1)}>
          <ArrowUpIcon />
        </Button>
        <Button variant="ghost" size="icon" aria-label={`Move ${label} down`} disabled={last} onClick={() => onMove(1)}>
          <ArrowDownIcon />
        </Button>
        <Button variant="ghost" size="icon" aria-label={`Hide ${label}`} onClick={onHide}>
          <EyeOffIcon />
        </Button>
      </span>
    </li>
  );
}
