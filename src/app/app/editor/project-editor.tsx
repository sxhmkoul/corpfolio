"use client";

import { LoaderCircleIcon, RefreshCwIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { capturableUrl, githubRepo } from "@/lib/capture/address";
import { mediaUrl } from "@/lib/media/url";
import { PROJECT_KINDS, type Project, type ProjectKind } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { captureProject } from "../actions";
import { TagsField, TextArea, TextField, Toggle } from "./fields";
import { ImageField, ImageListField } from "./media-fields";

const KIND_TEXT: Record<ProjectKind, { label: string; link: string; hint: string }> = {
  site: { label: "Live site", link: "Site address", hint: "We take a screenshot of the page." },
  repo: { label: "GitHub repository", link: "Repository address", hint: "We show its description and languages." },
  writeup: { label: "Private work", link: "", hint: "A write-up of work you can't link to." },
};

/** Everything about one project: its kind, link and capture, story, image and visibility. */
export function ProjectFields({ p, update }: { p: Project; update: (patch: Partial<Project>) => void }) {
  const kindName = useId();
  // The link the current capture is for, so leaving the field only captures a new address.
  const [capturedFor, setCapturedFor] = useState(p.capturedAt ? p.link : "");
  const [note, setNote] = useState<string | null>(null);
  const [capturing, start] = useTransition();

  const capture = (link: string) =>
    start(async () => {
      setNote(null);
      const res = await captureProject(link).catch(() => null);
      setCapturedFor(link);
      if (!res) return setNote("Couldn't reach the server. Try Refresh in a moment.");
      if (!res.ok) return setNote(res.error);
      const c = res.value;
      if (c.kind === "repo") update({ repo: c.repo, capturedAt: c.capturedAt, title: p.title || c.title });
      else update({ shotKey: c.shotKey ?? "", capturedAt: c.capturedAt, title: p.title || c.title });
    });

  const linkReady =
    p.kind !== "writeup" &&
    Boolean(capturableUrl(p.link)) &&
    (p.kind === "site" || Boolean(githubRepo(capturableUrl(p.link)!)));

  return (
    <>
      <fieldset>
        <legend className="text-small font-semibold">What is it?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {PROJECT_KINDS.map((k) => (
            <label
              key={k}
              className="flex cursor-pointer gap-2.5 border border-rule bg-card p-2.5 transition-colors has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name={kindName}
                checked={p.kind === k}
                onChange={() => update({ kind: k })}
                className="mt-0.5 size-4 shrink-0 accent-ink"
              />
              <span>
                <span className="block text-small font-semibold">{KIND_TEXT[k].label}</span>
                <span className="block text-caption text-slate">{KIND_TEXT[k].hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {p.kind !== "writeup" && (
        <div className="flex flex-col gap-2">
          <div onBlur={() => linkReady && p.link !== capturedFor && capture(p.link)}>
            <TextField
              label={KIND_TEXT[p.kind].link}
              value={p.link}
              onChange={(link) => update({ link })}
              type="url"
              inputMode="url"
              placeholder={p.kind === "repo" ? "https://github.com/you/project" : "https://"}
              maxLength={500}
            />
          </div>
          <CaptureStatus p={p} capturing={capturing} note={note} />
          {linkReady && (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => capture(p.link)}
              disabled={capturing}
            >
              {capturing ? (
                <LoaderCircleIcon className="animate-spin" data-icon="inline-start" aria-hidden />
              ) : (
                <RefreshCwIcon data-icon="inline-start" aria-hidden />
              )}
              {capturing
                ? "Capturing…"
                : p.capturedAt
                  ? "Refresh"
                  : p.kind === "repo"
                    ? "Get details"
                    : "Take screenshot"}
            </Button>
          )}
        </div>
      )}

      <TextField label="Title" value={p.title} onChange={(title) => update({ title })} maxLength={100} />
      <TextField
        label="Your role"
        value={p.role}
        onChange={(role) => update({ role })}
        placeholder="Design lead, with 2 engineers and a PM"
        maxLength={200}
      />
      <TextArea label="The problem" value={p.problem} onChange={(problem) => update({ problem })} maxLength={600} />
      <TextArea label="What you did" value={p.work} onChange={(work) => update({ work })} maxLength={1200} rows={4} />
      <TextField
        label="Result"
        value={p.outcome}
        onChange={(outcome) => update({ outcome })}
        placeholder="Failed payments down 38%"
        maxLength={300}
        hint="A number if you have one."
      />

      <ImageField
        label="Your own image"
        value={p.imageKey}
        onChange={(imageKey) => update({ imageKey })}
        hint={
          p.kind === "site"
            ? "Shown instead of the screenshot. PNG, JPEG or WebP, up to 5 MB."
            : "Shown on the tile. PNG, JPEG or WebP, up to 5 MB."
        }
      />
      {p.imageUrl && (
        <div className="flex flex-wrap items-center gap-3 text-caption text-slate">
          <span>Image from an address you pasted earlier, used when there&apos;s no image of your own.</span>
          <Button variant="ghost" size="sm" onClick={() => update({ imageUrl: "" })}>
            Stop using it
          </Button>
        </div>
      )}
      {p.kind === "writeup" && (
        <ImageListField
          label="More images"
          values={p.images}
          onChange={(images) => update({ images })}
          max={4}
          hint="Screens or diagrams you're allowed to show. Up to 4."
        />
      )}

      <TagsField label="Tags" value={p.tags} onChange={(tags) => update({ tags })} max={10} />
      <Toggle
        label="Confidential (NDA)"
        checked={p.confidential}
        onChange={(confidential) => update({ confidential })}
        hint="Hidden from your public site. Shown only on private links you allow."
      />
    </>
  );
}

/** What the capture found, or why it didn't. */
function CaptureStatus({ p, capturing, note }: { p: Project; capturing: boolean; note: string | null }) {
  if (capturing) {
    return (
      <p role="status" className="text-caption text-slate">
        {p.kind === "repo" ? "Getting the repository's details…" : "Taking a screenshot. This can take a few seconds."}
      </p>
    );
  }
  if (note) {
    return (
      <p role="alert" className="text-caption text-danger">
        {note}
      </p>
    );
  }
  if (p.kind === "repo" && p.capturedAt) {
    return (
      <p className="text-caption text-slate">
        {p.repo.description || "No description on GitHub."}
        {p.repo.languages.length > 0 && <> · {p.repo.languages.join(", ")}</>}
      </p>
    );
  }
  if (p.kind === "site" && p.shotKey) {
    return (
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- stored screenshot */}
        <img
          src={mediaUrl(p.shotKey)}
          alt=""
          className={cn("h-16 w-26 border border-rule object-cover object-top", p.imageKey && "opacity-50")}
        />
        <p className="text-caption text-slate">
          {p.imageKey ? "Screenshot, replaced by your own image." : "Screenshot shown on your site."}
        </p>
      </div>
    );
  }
  return null;
}
