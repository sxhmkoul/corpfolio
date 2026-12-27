"use client";

import { Button } from "@/components/ui/button";
import { capturableUrl, githubRepo } from "@/lib/capture/address";
import { mediaUrl } from "@/lib/media/url";
import type { Project } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { captureProject } from "../actions";
import { CaptureButton, useCapture } from "./capture-controls";
import { TextArea, TextField, Toggle, type ItemUpdate } from "./fields";
import { TagsField } from "./tags-field";
import { KindPicker } from "./kind-picker";
import { ImageField, ImageListField } from "./media-fields";

const LINK_LABEL = { site: "Site address", repo: "Repository address" } as const;

/** Everything about one project: its kind, link and capture, story, image and visibility. */
export function ProjectFields({ p, update }: { p: Project; update: ItemUpdate<Project> }) {
  const { capture, capturing, note, capturedFor } = useCapture(
    (link) => captureProject(link, p.kind === "repo" ? "repo" : "site"),
    (c, link) =>
      update((cur) => {
        // A capture that finishes after the owner changed the link or the kind is for old work.
        if (cur.link !== link || cur.kind !== c.kind) return {};
        return c.kind === "repo"
          ? { repo: c.repo, capturedAt: c.capturedAt, title: cur.title || c.title }
          : { shotKey: c.shotKey ?? "", capturedAt: c.capturedAt, title: cur.title || c.title };
      }),
    p.capturedAt ? p.link : "",
  );

  const linkReady =
    p.kind !== "writeup" &&
    Boolean(capturableUrl(p.link)) &&
    (p.kind === "site" || Boolean(githubRepo(capturableUrl(p.link)!)));

  return (
    <>
      <KindPicker legend="What is it?" value={p.kind} onChange={(kind) => update({ kind })} />

      {p.kind !== "writeup" && (
        <div className="flex flex-col gap-2">
          <div onBlur={() => linkReady && p.link !== capturedFor && capture(p.link)}>
            <TextField
              label={LINK_LABEL[p.kind]}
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
            <CaptureButton
              capturing={capturing}
              captured={Boolean(p.capturedAt)}
              label={p.kind === "repo" ? "Get details" : "Take screenshot"}
              onClick={() => capture(p.link)}
            />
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
          <span>
            The image from the address you pasted earlier no longer shows on your site. Upload it above to show it
            again.
          </span>
          <Button variant="ghost" size="sm" onClick={() => update({ imageUrl: "" })}>
            Remove the address
          </Button>
        </div>
      )}
      {p.kind === "writeup" && (
        <ImageListField
          label="More images"
          values={p.images}
          onChange={(change) => update((cur) => ({ images: change(cur.images) }))}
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
