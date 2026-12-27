"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Copies a line of text, and says so. Where the browser won't let it, the text beside it can still be selected. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [said, setSaid] = useState<"copied" | "failed" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid("copied");
    } catch {
      setSaid("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(null), 2400);
  };
  const Icon = said === "copied" ? CheckIcon : CopyIcon;
  return (
    <button type="button" data-part="button" data-kind="secondary" onClick={copy} className="site-copy">
      <Icon aria-hidden className="size-4" />
      <span role="status">{said === "copied" ? "Copied" : said === "failed" ? "Select it to copy" : label}</span>
    </button>
  );
}
