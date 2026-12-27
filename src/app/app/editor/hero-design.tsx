"use client";

import type { ReactNode } from "react";
import { careerOf } from "@/lib/profile/career";
import type { ProfileData, SiteHero } from "@/lib/profile/schema";
import {
  HERO_ENTER,
  HERO_LAYOUTS,
  HERO_SURFACES,
  SECTION_STYLE,
  keysOf,
  type HeroLayout,
  type HeroSurface,
} from "@/lib/profile/site-options";
import { cn } from "@/lib/utils";
import { ImageField } from "./media-fields";
import { OptionSelect } from "./section-design";

const bar = (x: number, y: number, width: number, height = 2) => (
  <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} />
);
const picture = (x: number, y: number, width: number, height: number) => (
  <rect key={`p${x}-${y}`} x={x} y={y} width={width} height={height} opacity={0.3} />
);

/** Each introduction as a small plan: solid bars are type, pale blocks are pictures. */
const PLANS: Record<HeroLayout, ReactNode> = {
  standard: [bar(5, 8, 30, 5), bar(5, 17, 24), bar(5, 22, 34), bar(5, 25, 30), bar(5, 31, 10, 4)],
  poster: [bar(5, 6, 54, 9), bar(5, 17, 38, 9), bar(5, 29, 54, 1), bar(5, 33, 20), bar(35, 33, 24)],
  photo: [bar(5, 12, 26, 5), bar(5, 21, 22), bar(5, 25, 26), bar(5, 31, 10, 4), picture(38, 5, 21, 30)],
  cover: [picture(0, 0, 64, 24), bar(5, 21, 28, 6), bar(5, 31, 20), bar(36, 31, 22)],
  card: [picture(18, 5, 28, 17), bar(22, 9, 12), bar(22, 13, 8, 1), bar(14, 26, 36, 4), bar(24, 33, 16)],
  strip: [bar(5, 5, 30, 5), bar(5, 13, 20), picture(5, 19, 22, 14), picture(30, 19, 22, 14), picture(55, 19, 9, 14)],
  resume: [
    bar(5, 6, 22, 4),
    bar(49, 6, 10, 4),
    bar(5, 13, 54),
    ...[18, 23, 28, 33].flatMap((y) => [bar(5, y, 9), bar(20, y, 34 - (y % 4) * 4)]),
  ],
  stage: [picture(29, 0, 7, 24), picture(38, 0, 7, 28), picture(47, 0, 7, 24), bar(5, 18, 40, 9), bar(5, 32, 20)],
  career: [
    picture(5, 12, 14, 7),
    picture(20, 8, 16, 11),
    picture(37, 3, 22, 16),
    bar(5, 20, 54, 1),
    bar(5, 24, 40, 7),
    bar(5, 34, 20),
  ],
};

/** What a design is still waiting for, in the owner's words, or null when it can be shown. */
function missing(data: ProfileData): string | null {
  const { layout, image } = data.site.hero;
  if (layout === "stage" && data.site.art === "none")
    return "Choose a sculpture under Look to see this design. Until then your site shows Statement.";
  if (layout === "photo" && !image) return "Add a photo to see this design. Until then your site shows Statement.";
  const pictured = data.projects.some((p) => !p.confidential && (p.imageKey || (p.kind === "site" && p.shotKey)));
  if (layout === "cover" && !image && !pictured)
    return "Add a picture here or on a project to see this design. Until then your site shows Statement.";
  if (layout === "career" && careerOf(data.experience, Infinity).length === 0)
    return "Add a job with its dates to see this design. Until then your site shows Statement.";
  if (layout === "career" && data.site.sections.some((s) => s.key === "experience" && s.hidden))
    return "Show Experience on your page to see this design. Until then your site shows Statement.";
  if (layout === "strip" && data.projects.length === 0)
    return "Add a project to see this design. Until then your site shows Statement.";
  return null;
}

/** The introduction's design: which plan, the picture it needs, its background and spacing. */
export function HeroDesign({
  data,
  onLayout,
  onChange,
}: {
  data: ProfileData;
  onLayout: (layout: HeroLayout) => void;
  onChange: (patch: Partial<SiteHero>) => void;
}) {
  const hero = data.site.hero;
  const waiting = missing(data);
  return (
    <div className="flex w-full flex-col gap-4 pt-1 pb-2">
      <div role="group" aria-label="Introduction design" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {keysOf(HERO_LAYOUTS).map((key) => {
          const selected = hero.layout === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              title={HERO_LAYOUTS[key].hint}
              onClick={() => onLayout(key)}
              className={cn(
                "flex flex-col border-2 bg-card text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                selected ? "border-ink" : "border-rule hover:border-rule-strong",
              )}
            >
              <svg viewBox="0 0 64 40" aria-hidden className="w-full bg-mist" fill="currentColor">
                {PLANS[key]}
              </svg>
              <span className="px-2 py-1.5 text-caption font-semibold">{HERO_LAYOUTS[key].label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-caption text-slate" role="status">
        {waiting ?? HERO_LAYOUTS[hero.layout].hint}
      </p>
      {(hero.layout === "photo" || hero.layout === "cover") && (
        <ImageField
          label={hero.layout === "photo" ? "Your photo" : "Cover picture"}
          value={hero.image}
          onChange={(image) => onChange({ image })}
          hint={
            hero.layout === "photo"
              ? "A portrait works best, at least 800 pixels tall."
              : "Empty uses your first project's picture."
          }
        />
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <OptionSelect
          label="Background"
          value={hero.surface}
          options={Object.fromEntries(HERO_SURFACES.map((s) => [s, SECTION_STYLE.surface.options[s]]))}
          onChange={(surface) => onChange({ surface: surface as HeroSurface })}
        />
        {/* These two fill the screen, so they have a movement of their own and no spacing to set. */}
        {hero.layout === "stage" || hero.layout === "career" ? (
          <OptionSelect
            label="Movement"
            value={hero.enter}
            options={HERO_ENTER}
            onChange={(enter) => onChange({ enter: enter as SiteHero["enter"] })}
          />
        ) : (
          <OptionSelect
            label="Spacing"
            value={hero.space}
            options={SECTION_STYLE.space.options}
            onChange={(space) => onChange({ space: space as SiteHero["space"] })}
          />
        )}
      </div>
    </div>
  );
}
