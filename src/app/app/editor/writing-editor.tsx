"use client";

import { LoaderCircleIcon, RefreshCwIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { capturableUrl } from "@/lib/capture/address";
import { mediaUrl } from "@/lib/media/url";
import type { Writing } from "@/lib/profile/schema";
import { captureWriting } from "../actions";
import { TextArea, TextField } from "./fields";

/** One article, talk or video: its address, and the preview card captured from it. */
export function WritingFields({ w, update }: { w: Writing; update: (patch: Partial<Writing>) => void }) {
  const [capturedFor, setCapturedFor] = useState(w.capturedAt ? w.url : "");
  const [note, setNote] = useState<string | null>(null);
  const [capturing, start] = useTransition();
  const ready = Boolean(capturableUrl(w.url));

  const capture = (url: string) =>
    start(async () => {
      setNote(null);
      const res = await captureWriting(url).catch(() => null);
      setCapturedFor(url);
      if (!res) return setNote("Couldn't reach the server. Try Refresh in a moment.");
      if (!res.ok) return setNote(res.error);
      const c = res.value;
      // Captured text fills only what the owner left empty; the image is always the latest.
      update({
        title: w.title || c.title,
        description: w.description || c.description,
        source: w.source || c.source,
        imageKey: c.imageKey ?? "",
        capturedAt: c.capturedAt,
      });
    });

  return (
    <>
      <div className="flex flex-col gap-2">
        <div onBlur={() => ready && w.url !== capturedFor && capture(w.url)}>
          <TextField
            label="Address"
            value={w.url}
            onChange={(url) => update({ url })}
            type="url"
            inputMode="url"
            placeholder="https://"
            maxLength={500}
          />
        </div>
        {capturing && (
          <p role="status" className="text-caption text-slate">
            Getting the page&apos;s preview…
          </p>
        )}
        {note && !capturing && (
          <p role="alert" className="text-caption text-danger">
            {note}
          </p>
        )}
        {w.imageKey && !capturing && (
          // eslint-disable-next-line @next/next/no-img-element -- stored preview
          <img src={mediaUrl(w.imageKey)} alt="" className="h-16 w-30 border border-rule object-cover object-top" />
        )}
        {ready && (
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => capture(w.url)}
            disabled={capturing}
          >
            {capturing ? (
              <LoaderCircleIcon className="animate-spin" data-icon="inline-start" aria-hidden />
            ) : (
              <RefreshCwIcon data-icon="inline-start" aria-hidden />
            )}
            {w.capturedAt ? "Refresh" : "Get preview"}
          </Button>
        )}
      </div>
      <TextField label="Title" value={w.title} onChange={(title) => update({ title })} maxLength={160} />
      <TextField
        label="Where it appeared"
        value={w.source}
        onChange={(source) => update({ source })}
        placeholder="Medium, JSConf India, a podcast"
        maxLength={80}
      />
      <TextArea
        label="One line about it"
        value={w.description}
        onChange={(description) => update({ description })}
        maxLength={300}
        rows={2}
      />
    </>
  );
}
