"use client";

import { useId } from "react";
import { PROJECT_KIND_INFO, PROJECT_KINDS, type ProjectKind } from "@/lib/profile/schema";

/** Live site, GitHub repository or private write-up, as three labelled radio cards. */
export function KindPicker({
  legend,
  hideLegend,
  value,
  onChange,
}: {
  legend: string;
  hideLegend?: boolean;
  value: ProjectKind;
  onChange: (kind: ProjectKind) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className={hideLegend ? "sr-only" : "mb-2 text-small font-semibold"}>{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {PROJECT_KINDS.map((k) => (
          <label
            key={k}
            className="flex cursor-pointer gap-2.5 border border-rule bg-card p-3 transition-colors has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              value={k}
              checked={value === k}
              onChange={() => onChange(k)}
              className="mt-0.5 size-4 shrink-0 accent-ink"
            />
            <span>
              <span className="block text-small font-semibold">{PROJECT_KIND_INFO[k].label}</span>
              <span className="block text-caption text-slate">{PROJECT_KIND_INFO[k].hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
