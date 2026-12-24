"use client";

import Link from "next/link";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LAYOUT_LABELS,
  SECTION_LABELS,
  SECTION_LAYOUTS,
  WIDGET_KEYS,
  type ProfileData,
  type SectionKey,
  type SiteSection,
} from "@/lib/profile/schema";
import { hasContent } from "@/lib/profile/views";
import { FOOTER_LAYOUTS, HEADER_LAYOUTS, STYLE_OPTIONS } from "@/lib/profile/site-options";
import { groupFor } from "./groups";
import { addSection, moveSection } from "@/lib/profile/site-order";
import { CustomCssPanel } from "./custom-css-panel";
import { HeroDesign } from "./hero-design";
import { SectionDesign } from "./section-design";
import { ThemeEditor } from "./theme-editor";

type Site = ProfileData["site"];

/**
 * The Site panel: the look and theme (ThemeEditor), then the page from top to bottom: header, introduction,
 * the sections in order, footer. Each has a design of its own. Reordering uses buttons, which work by touch
 * and keyboard alike (KTD10).
 */
export function SitePanel({
  data,
  onSite,
  onShow,
  theme,
  customCss,
}: {
  data: ProfileData;
  /** Changes apply to the latest site, so an image that finishes uploading late undoes nothing. */
  onSite: (change: (site: Site) => Site) => void;
  /** Points the preview at the part being changed; `play` also runs its movement once the change is saved. */
  onShow: (part: string, play?: boolean) => void;
  theme: ComponentProps<typeof ThemeEditor>;
  customCss: ComponentProps<typeof CustomCssPanel>;
}) {
  const { header, footer, sections } = data.site;
  const shown = sections.filter((s) => !s.hidden);
  const hidden = sections.filter((s) => s.hidden);
  const isWidget = (s: SiteSection) => (WIDGET_KEYS as readonly SectionKey[]).includes(s.key);
  const addable = [
    { title: "Add a section", sections: hidden.filter((s) => !isWidget(s)) },
    { title: "Add a widget", sections: hidden.filter(isWidget) },
  ].filter((g) => g.sections.length > 0);
  const onSections = (change: (sections: SiteSection[]) => SiteSection[]) =>
    onSite((site) => ({ ...site, sections: change(site.sections) }));
  const set = (key: SectionKey, patch: Partial<SiteSection>) => {
    onSections((all) => all.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    onShow(key, patch.enter !== undefined && patch.enter !== "none");
  };
  /** Copies a section's design, but not its heading, layout or picture, to the others. */
  const applyToAll = (from: SiteSection) =>
    onSections((all) =>
      all.map((s) => ({
        ...s,
        ...(Object.fromEntries(STYLE_OPTIONS.map((o) => [o, from[o]])) as Partial<SiteSection>),
      })),
    );

  return (
    <div className="flex flex-col gap-8">
      <ThemeEditor {...theme} />

      <div>
        <h3 className="text-small font-semibold">Page</h3>
        <p className="mt-0.5 text-caption text-slate">
          In the order readers see it. Sections with nothing in them yet stay off your site.
        </p>
        <ol className="mt-3 flex flex-col border border-rule bg-background">
          <PageRow label="Header">
            <LayoutSelect
              label="Header"
              value={header.layout}
              options={HEADER_LAYOUTS}
              onChange={(layout) => {
                onSite((site) => ({ ...site, header: { layout: layout as Site["header"]["layout"] } }));
                onShow("header");
              }}
            />
          </PageRow>
          <PageRow
            label="Introduction"
            design={
              <>
                <HeroDesign
                  data={data}
                  onChange={(patch) => {
                    onSite((site) => ({ ...site, hero: { ...site.hero, ...patch } }));
                    onShow("hero");
                  }}
                />
                <SeeAll part="hero" />
              </>
            }
          />
          {shown.map((s, i) => {
            const label = SECTION_LABELS[s.key];
            const layouts = SECTION_LAYOUTS[s.key] as readonly string[];
            return (
              <PageRow
                key={s.key}
                label={label}
                note={
                  !hasContent(data, s.key) && (
                    <>
                      Nothing in it yet, so readers don&apos;t see it.{" "}
                      <button
                        type="button"
                        className="font-semibold text-ink underline"
                        onClick={() => openGroup(groupFor(s.key))}
                        aria-label={`Fill in ${label}`}
                      >
                        Fill it in
                      </button>
                    </>
                  )
                }
                design={
                  <>
                    <SectionDesign
                      section={s}
                      onChange={(patch) => set(s.key, patch)}
                      onApplyToAll={() => applyToAll(s)}
                    />
                    <SeeAll part={s.key} />
                  </>
                }
                move={
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${label} up`}
                      disabled={i === 0}
                      onClick={() => onSections((all) => moveSection(all, s.key, -1))}
                    >
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Move ${label} down`}
                      disabled={i === shown.length - 1}
                      onClick={() => onSections((all) => moveSection(all, s.key, 1))}
                    >
                      <ArrowDownIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Hide ${label}`}
                      onClick={() => set(s.key, { hidden: true })}
                    >
                      <EyeOffIcon />
                    </Button>
                  </>
                }
              >
                <LayoutSelect
                  label={label}
                  value={s.layout}
                  options={Object.fromEntries(layouts.map((l) => [l, LAYOUT_LABELS[l] ?? l]))}
                  onChange={(layout) => set(s.key, { layout: layout as SiteSection["layout"] })}
                />
              </PageRow>
            );
          })}
          <PageRow label="Footer">
            <LayoutSelect
              label="Footer"
              value={footer.layout}
              options={FOOTER_LAYOUTS}
              onChange={(layout) => {
                onSite((site) => ({ ...site, footer: { layout: layout as Site["footer"]["layout"] } }));
                onShow("footer");
              }}
            />
          </PageRow>
        </ol>
      </div>

      {addable.map((group) => (
        <div key={group.title}>
          <h3 className="text-small font-semibold">{group.title}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {group.sections.map((s) => (
              <li key={s.key}>
                <Button variant="outline" size="sm" onClick={() => onSections((all) => addSection(all, s.key))}>
                  <PlusIcon data-icon="inline-start" aria-hidden />
                  {SECTION_LABELS[s.key]}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <CustomCssPanel {...customCss} />
    </div>
  );
}

/** Opens an editor group and brings it into view. */
export function openGroup(id: string) {
  const group = document.getElementById(id);
  if (!(group instanceof HTMLDetailsElement)) return;
  group.open = true;
  group.scrollIntoView();
  group.querySelector("summary")?.focus({ preventScroll: true });
}

/** The same part's designs side by side, on the owner's own content. */
function SeeAll({ part }: { part: string }) {
  return (
    <Link href={`/app/library?part=${part}`} className="inline-block py-2 text-small font-semibold underline">
      See every design in the library
    </Link>
  );
}

function LayoutSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <>
      <label htmlFor={id} className="sr-only">
        Layout for {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 border border-input bg-card px-2 text-small"
      >
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </>
  );
}

/** One part of the page: its name, its layout, its design behind a button, and where it sits. */
function PageRow({
  label,
  note,
  children,
  design,
  move,
}: {
  label: string;
  note?: ReactNode;
  children?: ReactNode;
  design?: ReactNode;
  move?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule px-3 py-2 last:border-b-0">
      <span className="mr-auto min-w-0 text-small font-semibold">{label}</span>
      {children}
      {design && (
        <Button
          variant={open ? "default" : "outline"}
          size="sm"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`Design ${label}`}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontalIcon data-icon="inline-start" aria-hidden />
          Design
        </Button>
      )}
      {move && <span className="flex">{move}</span>}
      {note && <p className="w-full text-caption text-slate">{note}</p>}
      {design && (
        <div id={id} hidden={!open} className="w-full">
          {open && design}
        </div>
      )}
    </li>
  );
}
