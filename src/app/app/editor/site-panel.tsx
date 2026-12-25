"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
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
import { cn } from "@/lib/utils";
import { hasContent } from "@/lib/profile/views";
import { FOOTER_LAYOUTS, HEADER_LAYOUTS, HERO_LAYOUTS, STYLE_OPTIONS } from "@/lib/profile/site-options";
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
  onSection,
  theme,
  customCss,
}: {
  data: ProfileData;
  /** Changes apply to the latest site, so an image that finishes uploading late undoes nothing. */
  onSite: (change: (site: Site) => Site) => void;
  /** Points the preview at the part being changed; `play` also runs its movement once the change is saved. */
  onShow: (part: string, play?: boolean) => void;
  /** Puts one section in the preview, with sample content while it is empty; null when none is selected. */
  onSection: (key: SectionKey | null) => void;
  theme: ComponentProps<typeof ThemeEditor>;
  customCss: ComponentProps<typeof CustomCssPanel>;
}) {
  /** The part being changed. One at a time, so the page reads as a list and not as fifty controls. */
  const [selected, setSelected] = useState<string | null>(null);
  const row = (part: string) => ({
    selected: selected === part,
    onSelect: () => {
      const next = selected === part ? null : part;
      setSelected(next);
      onSection(sections.find((s) => s.key === next)?.key ?? null);
      if (next) onShow(next);
    },
  });
  const { header, footer, sections } = data.site;
  const shown = sections.filter((s) => !s.hidden);
  const hidden = sections.filter((s) => s.hidden);
  const isWidget = (s: SiteSection) => (WIDGET_KEYS as readonly SectionKey[]).includes(s.key);
  const addable = [
    { title: "Add a section", sections: hidden.filter((s) => !isWidget(s)) },
    { title: "Add a widget", sections: hidden.filter(isWidget) },
  ].filter((g) => g.sections.length > 0);
  /** Puts a section on the page and opens its row, which is where the owner carries on. */
  const list = useRef<HTMLOListElement>(null);
  const added = useRef<SectionKey>(undefined);
  const add = (key: SectionKey) => {
    added.current = key;
    onSections((all) => addSection(all, key));
    setSelected(key);
    onSection(key);
  };
  useEffect(() => {
    if (!added.current) return;
    const button = list.current?.querySelector<HTMLElement>(`[data-row="${added.current}"] > button`);
    added.current = undefined;
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center" });
  });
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
          In the order readers see it. Choose a part to change its design or move it. Sections with nothing in them yet
          stay off your site.
        </p>
        <ol ref={list} className="mt-3 flex flex-col border border-rule bg-background">
          <PageRow label="Header" now={HEADER_LAYOUTS[header.layout]} {...row("header")}>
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
            now={HERO_LAYOUTS[data.site.hero.layout].label}
            {...row("hero")}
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
                part={s.key}
                label={label}
                now={LAYOUT_LABELS[s.layout] ?? s.layout}
                {...row(s.key)}
                note={
                  !hasContent(data, s.key) && (
                    <>
                      Nothing in it yet, so readers don&apos;t see it.
                      {selected === s.key && " The preview shows sample content."}{" "}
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
                      variant="outline"
                      size="sm"
                      aria-label={`Move ${label} up`}
                      disabled={i === 0}
                      onClick={() => onSections((all) => moveSection(all, s.key, -1))}
                    >
                      <ArrowUpIcon data-icon="inline-start" aria-hidden />
                      Move up
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Move ${label} down`}
                      disabled={i === shown.length - 1}
                      onClick={() => onSections((all) => moveSection(all, s.key, 1))}
                    >
                      <ArrowDownIcon data-icon="inline-start" aria-hidden />
                      Move down
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Hide ${label}`}
                      onClick={() => {
                        set(s.key, { hidden: true });
                        setSelected(null);
                        onSection(null);
                      }}
                    >
                      <EyeOffIcon data-icon="inline-start" aria-hidden />
                      Hide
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
          <PageRow label="Footer" now={FOOTER_LAYOUTS[footer.layout]} {...row("footer")}>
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
                <Button variant="outline" size="sm" onClick={() => add(s.key)}>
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
      <label htmlFor={id} className="text-small font-semibold">
        Layout<span className="sr-only"> for {label}</span>
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-9 w-full border border-input bg-card px-2.5 text-base md:text-small"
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

/** One part of the page. Closed it is a name and its layout; selected, its design and where it sits. */
function PageRow({
  part,
  label,
  now,
  note,
  children,
  design,
  move,
  selected,
  onSelect,
}: {
  part?: SectionKey;
  label: string;
  /** The layout it has now. */
  now: string;
  note?: ReactNode;
  children?: ReactNode;
  design?: ReactNode;
  move?: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  const id = useId();
  return (
    <li data-row={part} className="border-b border-rule last:border-b-0">
      <button
        type="button"
        aria-expanded={selected}
        aria-controls={id}
        onClick={onSelect}
        className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-ink/[0.03] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink aria-expanded:bg-ink aria-expanded:text-background"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-small font-semibold">{label}</span>
          <span className={cn("text-small", !selected && "text-slate")}>{now}</span>
        </span>
        <SlidersHorizontalIcon className="size-4 shrink-0" aria-hidden />
      </button>
      {note && <p className={cn("px-3 pb-2.5 text-caption text-slate", selected && "pt-3")}>{note}</p>}
      <div id={id} hidden={!selected}>
        {selected && (
          <div className="flex flex-col gap-5 border-b border-rule px-3 py-4 last:border-b-0">
            {move && <div className="flex flex-wrap gap-2">{move}</div>}
            {children && <div>{children}</div>}
            {design && <div>{design}</div>}
          </div>
        )}
      </div>
    </li>
  );
}
