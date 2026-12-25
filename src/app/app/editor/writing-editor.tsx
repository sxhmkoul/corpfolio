"use client";

import { capturableUrl } from "@/lib/capture/address";
import { mediaUrl } from "@/lib/media/url";
import type { Writing } from "@/lib/profile/schema";
import { captureWriting } from "../actions";
import { CaptureButton, useCapture } from "./capture-controls";
import { TextArea, TextField, type ItemUpdate } from "./fields";

/** One article, talk or video: its address, and the preview card captured from it. */
export function WritingFields({ w, update }: { w: Writing; update: ItemUpdate<Writing> }) {
  const ready = Boolean(capturableUrl(w.url));
  // Captured text fills only what the owner left empty; the image is always the latest.
  const { capture, capturing, note, capturedFor } = useCapture(
    captureWriting,
    (c, link) =>
      update((cur) => {
        // A capture that finishes after the owner changed the address is for the old one.
        if (cur.url !== link) return {};
        return {
          title: cur.title || c.title,
          description: cur.description || c.description,
          source: cur.source || c.source,
          imageKey: c.imageKey ?? "",
          capturedAt: c.capturedAt,
        };
      }),
    w.capturedAt ? w.url : "",
  );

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
          <CaptureButton
            capturing={capturing}
            captured={Boolean(w.capturedAt)}
            label="Get preview"
            onClick={() => capture(w.url)}
          />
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
