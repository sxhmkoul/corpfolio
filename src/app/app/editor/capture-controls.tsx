"use client";

import { LoaderCircleIcon, RefreshCwIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "../actions";

/**
 * Runs a capture of a link and hands what it found, with the link it was for, to `apply`, or keeps a
 * note of why it didn't. `apply` should drop a result for a link the owner has since changed.
 * `capturedFor` is the link the current capture is for, so leaving the field only captures a new one.
 */
export function useCapture<T>(
  run: (link: string) => Promise<ActionResult<T>>,
  apply: (found: T, link: string) => void,
  initial: string,
) {
  const [capturedFor, setCapturedFor] = useState(initial);
  const [note, setNote] = useState<string | null>(null);
  const [capturing, start] = useTransition();
  const capture = (link: string) =>
    start(async () => {
      setNote(null);
      const res = await run(link).catch(() => null);
      setCapturedFor(link);
      if (!res) return setNote("Couldn't reach the server. Try Refresh in a moment.");
      if (!res.ok) return setNote(res.error);
      apply(res.value, link);
    });
  return { capture, capturing, note, capturedFor };
}

/** Starts a capture: named for a first capture, Refresh once one exists. */
export function CaptureButton({
  capturing,
  captured,
  label,
  onClick,
}: {
  capturing: boolean;
  captured: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button variant="outline" size="sm" className="self-start" onClick={onClick} disabled={capturing}>
      {capturing ? (
        <LoaderCircleIcon className="animate-spin" data-icon="inline-start" aria-hidden />
      ) : (
        <RefreshCwIcon data-icon="inline-start" aria-hidden />
      )}
      {capturing ? "Capturing…" : captured ? "Refresh" : label}
    </Button>
  );
}
