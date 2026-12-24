"use client";

import { ImagePlusIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { prepareImage } from "@/lib/client/image";
import { mediaUrl } from "@/lib/media/url";
import { uploadImage } from "../actions";

/** A stored image and its size in pixels (0 when the browser couldn't read it). */
export type Picked = { key: string; width: number; height: number };

/** Uploads one image and returns its key and size, or an error to show. */
async function upload(original: File): Promise<Picked | { error: string }> {
  const { file, width, height } = await prepareImage(original);
  const form = new FormData();
  form.set("file", file);
  try {
    const res = await uploadImage(form);
    return res.ok ? { key: res.value.key, width, height } : { error: res.error };
  } catch {
    return { error: "Couldn't upload that image. Check your connection and try again." };
  }
}

/** A hidden file picker opened by a button, so the control reads as an action, not a form field. */
function useImagePicker(onPicked: (image: Picked) => void, room = 1) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const picker = (
    <input
      ref={input}
      type="file"
      multiple={room > 1}
      accept="image/png,image/jpeg,image/webp"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        const chosen = [...(e.target.files ?? [])];
        e.target.value = "";
        if (chosen.length === 0) return;
        const files = chosen.slice(0, room);
        setError(null);
        start(async () => {
          const problems: string[] = [];
          // One at a time: they arrive in the order chosen, and one failure doesn't stop the rest.
          for (const file of files) {
            const res = await upload(file);
            if ("error" in res) problems.push(files.length > 1 ? `${file.name}: ${res.error}` : res.error);
            else onPicked(res);
          }
          if (chosen.length > room) problems.push(`There was room for ${room} more, so the rest were left out.`);
          if (problems.length > 0) setError(problems.join(" "));
        });
      }}
    />
  );
  return { picker, open: () => input.current?.click(), error, pending };
}

/** Uploads, showing a spinner while it runs. */
function UploadButton({ pending, label, onClick }: { pending: boolean; label: string; onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={pending} className="self-start">
      {pending ? (
        <LoaderCircleIcon className="animate-spin" data-icon="inline-start" aria-hidden />
      ) : (
        <ImagePlusIcon data-icon="inline-start" aria-hidden />
      )}
      {pending ? "Uploading…" : label}
    </Button>
  );
}

/** The upload error when there is one, else the hint. */
function FieldNote({ error, hint }: { error: string | null; hint?: string }) {
  if (error) {
    return (
      <p role="alert" className="text-caption text-danger">
        {error}
      </p>
    );
  }
  return hint ? <p className="text-caption text-slate">{hint}</p> : null;
}

/** One image the owner chooses: shown as a thumbnail with Upload, Replace and Remove. */
export function ImageField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (key: string, size: { width: number; height: number }) => void;
  hint?: string;
}) {
  const id = useId();
  const { picker, open, error, pending } = useImagePicker(({ key, ...size }) => onChange(key, size));
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <p id={id} className="text-small font-semibold">
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element -- stored image, any size
          <img src={mediaUrl(value)} alt="" className="h-16 w-26 border border-rule object-cover object-top" />
        )}
        <UploadButton pending={pending} label={value ? "Replace image" : "Upload image"} onClick={open} />
        {value && !pending && (
          <Button variant="ghost" size="sm" onClick={() => onChange("", { width: 0, height: 0 })}>
            <XIcon data-icon="inline-start" aria-hidden />
            Remove image
          </Button>
        )}
        {picker}
      </div>
      <FieldNote error={error} hint={hint} />
    </div>
  );
}

/** Up to `max` extra images, e.g. for a write-up. */
export function ImageListField({
  label,
  values,
  onChange,
  max,
  hint,
}: {
  label: string;
  values: string[];
  /** Changes are applied to the latest list, so an upload that finishes late keeps later removals. */
  onChange: (change: (keys: string[]) => string[]) => void;
  max: number;
  hint?: string;
}) {
  const id = useId();
  const { picker, open, error, pending } = useImagePicker(({ key }) =>
    onChange((keys) => [...keys, key].slice(0, max)),
  );
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <p id={id} className="text-small font-semibold">
        {label}
      </p>
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {values.map((key, i) => (
            <li key={key} className="flex flex-col items-start gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element -- stored image, any size */}
              <img src={mediaUrl(key)} alt="" className="h-16 w-26 border border-rule object-cover" />
              <Button variant="ghost" size="sm" onClick={() => onChange((keys) => keys.filter((k) => k !== key))}>
                <XIcon data-icon="inline-start" aria-hidden />
                Remove image {i + 1}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {values.length < max && <UploadButton pending={pending} label="Add an image" onClick={open} />}
      {picker}
      <FieldNote error={error} hint={hint} />
    </div>
  );
}

/** A button that uploads several images at once, up to `room` of them, handing each over as it lands. */
export function AddImages({
  room,
  onPicked,
  hint,
}: {
  room: number;
  onPicked: (image: Picked) => void;
  hint?: string;
}) {
  const { picker, open, error, pending } = useImagePicker(onPicked, room);
  return (
    <div className="flex flex-col gap-2">
      <UploadButton pending={pending} label="Add images" onClick={open} />
      {picker}
      <FieldNote error={error} hint={hint} />
    </div>
  );
}
