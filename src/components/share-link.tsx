"use client";

import { CheckIcon, CopyIcon, Share2Icon } from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { copyText } from "@/lib/client/copy";
import { cn } from "@/lib/utils";

const COPIED_MS = 2500;
const never = () => () => undefined;

/**
 * Copy and Share for the owner's public link. Share opens the phone's own sheet and shows only where there is
 * one. If the browser blocks copying, the link appears in a field to copy by hand.
 */
export function ShareLink({ url, title, className }: { url: string; title: string; className?: string }) {
  const id = useId();
  const canShare = useSyncExternalStore(
    never,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");
  useEffect(() => {
    if (state !== "copied") return;
    const t = setTimeout(() => setState("idle"), COPIED_MS);
    return () => clearTimeout(t);
  }, [state]);

  const copy = async () => setState((await copyText(url)) ? "copied" : "blocked");
  // Closing the sheet without choosing anything is not an error.
  const share = () => navigator.share({ title, url }).catch(() => undefined);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button onClick={copy}>
        {state === "copied" ? (
          <CheckIcon data-icon="inline-start" aria-hidden />
        ) : (
          <CopyIcon data-icon="inline-start" aria-hidden />
        )}
        {state === "copied" ? "Copied" : "Copy link"}
      </Button>
      {canShare && (
        <Button variant="outline" onClick={share}>
          <Share2Icon data-icon="inline-start" aria-hidden />
          Share
        </Button>
      )}
      <span role="status" className="sr-only">
        {state === "copied" && "Link copied"}
      </span>
      {state === "blocked" && (
        <div role="alert" className="w-full">
          <label htmlFor={id} className="text-small">
            Your browser blocked copying. Copy it from here:
          </label>
          <Input
            id={id}
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-1.5 max-w-md bg-card"
          />
        </div>
      )}
    </div>
  );
}
