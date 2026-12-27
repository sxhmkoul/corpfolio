"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { SITE_HEADINGS } from "@/components/site/headings";
import type { SiteSection } from "@/lib/profile/schema";
import { SECTION_STYLE, STYLE_OPTIONS, type SectionStyle } from "@/lib/profile/site-options";
import { TextField } from "./fields";
import { ImageField } from "./media-fields";

/** A labelled dropdown over one of the site's option lists. */
export function OptionSelect({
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
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-caption text-slate">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full border border-input bg-card px-2 text-small"
      >
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

/** One section's own design: its heading, background, spacing, divider and movement. */
export function SectionDesign({
  section,
  sculpture,
  onChange,
  onApplyToAll,
}: {
  section: SiteSection;
  /** Whether the site has a sculpture to put behind it. */
  sculpture: boolean;
  onChange: (patch: Partial<SiteSection>) => void;
  onApplyToAll: () => void;
}) {
  return (
    <div className="flex w-full flex-col gap-4 border-t border-rule pt-4 pb-2">
      <TextField
        label="Heading text"
        value={section.title}
        onChange={(title) => onChange({ title })}
        placeholder={SITE_HEADINGS[section.key]}
        maxLength={60}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {STYLE_OPTIONS.map((option) => (
          <OptionSelect
            key={option}
            label={SECTION_STYLE[option].label}
            value={section[option]}
            options={SECTION_STYLE[option].options}
            onChange={(value) => onChange({ [option]: value } as Partial<SectionStyle>)}
          />
        ))}
      </div>
      {section.surface === "art" && !sculpture && (
        <p className="text-caption text-slate">
          Choose a sculpture under Look to see it. Until then this section stays plain.
        </p>
      )}
      {section.surface === "image" && (
        <ImageField
          label="Background image"
          value={section.image}
          onChange={(image) => onChange({ image })}
          hint={
            section.image
              ? "It's darkened so your text stays easy to read."
              : "Add an image to see it. Until then this section stays plain."
          }
        />
      )}
      <Button variant="outline" size="sm" className="self-start" onClick={onApplyToAll}>
        Use this design for every section
      </Button>
    </div>
  );
}
