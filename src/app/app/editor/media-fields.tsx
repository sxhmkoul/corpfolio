"use client";

import { ImagePlusIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { mediaUrl } from "@/lib/media/url";
import { uploadImage } from "../actions";

/** Uploads one image and returns its key, or an error to show. */
async function upload(file: File): Promise<{ key: string } | { error: string }> {
  const form = new FormData();
  form.set("file", file);
  try {
    const res = await uploadImage(form);
    return res.ok ? { key: res.value.key } : { error: res.error };
  } catch {
    return { error: "Couldn't upload that image. Check your connection and try again." };
  }
}

/** A hidden file picker opened by a button, so the control reads as an action, not a form field. */
function useImagePicker(onPicked: (key: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const picker = (
    <input
      ref={input}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        setError(null);
        start(async () => {
          const res = await upload(file);
          if ("error" in res) setError(res.error);
          else onPicked(res.key);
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
  onChange: (key: string) => void;
  hint?: string;
}) {
  const id = useId();
  const { picker, open, error, pending } = useImagePicker(onChange);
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
          <Button variant="ghost" size="sm" onClick={() => onChange("")}>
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
  const { picker, open, error, pending } = useImagePicker((key) => onChange((keys) => [...keys, key].slice(0, max)));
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
