"use client";

import { MaximizeIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { BusinessCard } from "@/components/business-card";
import { Button } from "@/components/ui/button";
import type { CardStyle } from "@/lib/profile/schema";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** The card, plus a full-screen mode for letting someone scan it at an event. */
export function ShowCard({
  name,
  headline,
  host,
  qrSvg,
  details,
  look,
}: {
  look?: CardStyle;
  name: string;
  headline: string;
  host: string;
  qrSvg: string;
  details: string[];
}) {
  const [open, setOpen] = useState(false);

  // Keep the screen awake while someone scans.
  useEffect(() => {
    if (!open) return;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      ?.request("screen")
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => {
      lock?.release().catch(() => undefined);
    };
  }, [open]);

  return (
    <div>
      <BusinessCard name={name} headline={headline} host={host} qrSvg={qrSvg} details={details} look={look} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button size="lg" className="mt-4 w-full" />}>
          <MaximizeIcon data-icon="inline-start" />
          Show full screen for scanning
        </DialogTrigger>
        <DialogContent
          showCloseButton={false}
          className="top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center gap-8 rounded-none bg-card p-6 ring-0 sm:max-w-none"
        >
          <div className="w-full max-w-sm">
            <DialogTitle className="text-display font-extrabold break-words">{name}</DialogTitle>
            <DialogDescription className="mt-1 text-lead text-slate">
              {headline || "Scan to open my page"}
            </DialogDescription>
          </div>
          <div className="w-full max-w-sm" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <p className="max-w-full text-lead font-semibold break-all text-postbox">{host}</p>
          <DialogClose render={<Button variant="outline" size="lg" />}>Close</DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
}
