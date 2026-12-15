"use client";

import { useId, type ComponentProps } from "react";
import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LAYOUT_LABELS,
  SECTION_LABELS,
  SECTION_LAYOUTS,
  type ProfileData,
  type SectionKey,
} from "@/lib/profile/schema";
import type { SiteLook } from "@/lib/profile/site-look";
import { addSection, moveSection } from "./site-order";
import { CustomCssPanel } from "./custom-css-panel";
import { ThemeEditor } from "./theme-editor";

type Sections = ProfileData["site"]["sections"];

/**
 * The Site panel: the theme and its changes (ThemeEditor), and the sections between the fixed header and hero and the fixed
 * footer, in order, each with its layout. Reordering uses buttons, which work by touch and
 * keyboard alike (KTD10).
 */
export function SitePanel({
  sections,
  onChange,
  look,
  onLook,
  customCss,
}: {
  sections: Sections;
  onChange: (sections: Sections) => void;
  look: SiteLook;
  onLook: (look: SiteLook) => void;
  customCss: ComponentProps<typeof CustomCssPanel>;
}) {
  const shown = sections.filter((s) => !s.hidden);
  const hidden = sections.filter((s) => s.hidden);
  const set = (key: SectionKey, patch: Partial<Sections[number]>) =>
    onChange(sections.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  return (
    <div className="flex flex-col gap-8">
      <ThemeEditor look={look} onLook={onLook} />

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

      <CustomCssPanel {...customCss} />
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
