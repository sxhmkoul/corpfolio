"use client";

import { capturableUrl } from "@/lib/capture/address";
import { mediaUrl } from "@/lib/media/url";
import { webUrl } from "@/lib/profile/format";
import {
  comparisonSchema,
  faqSchema,
  GALLERY_MAX,
  gallerySchema,
  logoSchema,
  nowSchema,
  videoSchema,
  type Booking,
  type Comparison,
  type Faq,
  type GalleryImage,
  type Logo,
  type NowItem,
  type Video,
} from "@/lib/profile/schema";
import { captureVideo } from "../actions";
import { CaptureButton, useCapture } from "./capture-controls";
import { ListEditor, newId, TextArea, TextField, type ItemUpdate, type ListChange } from "./fields";
import { AddImages, ImageField } from "./media-fields";

/** The gallery's pictures: added several at a time, then captioned and put in order. */
export function GalleryFields({
  items,
  onChange,
}: {
  items: GalleryImage[];
  onChange: (change: ListChange<GalleryImage>) => void;
}) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={GALLERY_MAX}
      addLabel="Add images"
      makeItem={() => gallerySchema.parse({ id: newId() })}
      itemTitle={(g, i) => g.caption || `Picture ${i + 1}`}
      adder={
        <AddImages
          room={GALLERY_MAX - items.length}
          onPicked={({ key, width, height }) =>
            onChange((all) =>
              [...all, gallerySchema.parse({ id: newId(), imageKey: key, width, height })].slice(0, GALLERY_MAX),
            )
          }
          hint={`Choose several at once. Up to ${GALLERY_MAX}. Large photos are made smaller for you.`}
        />
      }
      render={(g, update) => (
        <div className="flex flex-wrap items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- stored image, any size */}
          <img src={mediaUrl(g.imageKey)} alt="" className="h-20 w-26 shrink-0 border border-rule object-cover" />
          <div className="min-w-0 flex-1 basis-32">
            <TextField
              label="Caption"
              value={g.caption}
              onChange={(caption) => update({ caption })}
              maxLength={160}
              hint="Say what it shows. It's also read out to people who can't see it."
            />
          </div>
        </div>
      )}
    />
  );
}

/** Before-and-after pairs. A pair appears on the site once it has both pictures. */
export function CompareFields({
  items,
  onChange,
}: {
  items: Comparison[];
  onChange: (change: ListChange<Comparison>) => void;
}) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={6}
      addLabel="Add a before and after"
      makeItem={() => comparisonSchema.parse({ id: newId() })}
      itemTitle={(c) => c.title || "New before and after"}
      render={(c, update) => (
        <>
          <TextField
            label="Title"
            value={c.title}
            onChange={(title) => update({ title })}
            placeholder="Checkout, redesigned"
            maxLength={100}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField label="Before picture" value={c.beforeKey} onChange={(beforeKey) => update({ beforeKey })} />
            <ImageField
              label="After picture"
              value={c.afterKey}
              onChange={(afterKey, size) => update({ afterKey, ...size })}
            />
          </div>
          <p className="text-caption text-slate">
            {c.beforeKey && c.afterKey
              ? "They line up best when both are the same size and show the same part."
              : "Add both pictures to show this on your site."}
          </p>
          <TextArea
            label="What changed"
            value={c.note}
            onChange={(note) => update({ note })}
            placeholder="Four steps became one, and failed payments fell 38%."
            maxLength={400}
            rows={2}
          />
          <div className="grid grid-cols-2 gap-4">
            <TextField
              label="Left label"
              value={c.beforeLabel}
              onChange={(beforeLabel) => update({ beforeLabel })}
              placeholder="Before"
              maxLength={24}
            />
            <TextField
              label="Right label"
              value={c.afterLabel}
              onChange={(afterLabel) => update({ afterLabel })}
              placeholder="After"
              maxLength={24}
            />
          </div>
        </>
      )}
    />
  );
}

/** The link to the owner's own booking page, and what a reader should know before opening it. */
export function BookingFields({ b, onChange }: { b: Booking; onChange: (patch: Partial<Booking>) => void }) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <TextField
          label="Booking address"
          value={b.url}
          onChange={(url) => onChange({ url })}
          type="url"
          inputMode="url"
          placeholder="https://cal.com/you"
          maxLength={500}
          hint="From Cal.com, Calendly, Google Calendar or any booking page you use."
        />
        <AddressNote url={b.url} from="your booking page" />
      </div>
      <TextField
        label="Invitation"
        value={b.intro}
        onChange={(intro) => onChange({ intro })}
        placeholder="Pick a time that suits you."
        maxLength={200}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Button text"
          value={b.button}
          onChange={(button) => onChange({ button })}
          placeholder="Book a time"
          maxLength={40}
        />
        <TextField
          label="Length"
          value={b.length}
          onChange={(length) => onChange({ length })}
          placeholder="30 minutes"
          maxLength={40}
        />
        <TextField
          label="Where"
          value={b.place}
          onChange={(place) => onChange({ place })}
          placeholder="Google Meet or phone"
          maxLength={60}
        />
        <TextField
          label="When"
          value={b.hours}
          onChange={(hours) => onChange({ hours })}
          placeholder="Weekdays, 10am to 6pm IST"
          maxLength={100}
        />
      </div>
    </>
  );
}

/** Says when a typed address isn't one a reader could follow yet. */
function AddressNote({ url, from }: { url: string; from: string }) {
  if (!url.trim() || webUrl(url)) return null;
  return (
    <p role="alert" className="text-caption text-danger">
      That isn&apos;t a full web address yet. Copy the link from {from}.
    </p>
  );
}

type Fields<T> = { items: T[]; onChange: (change: ListChange<T>) => void };

export function VideoFields({ items, onChange }: Fields<Video>) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={6}
      addLabel="Add a video"
      makeItem={() => videoSchema.parse({ id: newId() })}
      itemTitle={(v) => v.title || "New video"}
      render={(v, update) => <OneVideo v={v} update={update} />}
    />
  );
}

function OneVideo({ v, update }: { v: Video; update: ItemUpdate<Video> }) {
  // The lookup needs the full address, which owners often type without https://.
  const ready = Boolean(capturableUrl(webUrl(v.url) ?? ""));
  const { capture, capturing, note, capturedFor } = useCapture(
    (link) => captureVideo(webUrl(link) ?? link),
    // A lookup that finishes after the owner changed the address is for the old one.
    (c, link) => update((cur) => (cur.url === link ? { ...c, title: cur.title || c.title.slice(0, 120) } : {})),
    v.capturedAt ? v.url : "",
  );
  return (
    <>
      <div className="flex flex-col gap-2">
        <div onBlur={() => ready && !v.title && v.url !== capturedFor && capture(v.url)}>
          <TextField
            label="Video address"
            value={v.url}
            onChange={(url) => update({ url })}
            type="url"
            inputMode="url"
            placeholder="https://youtube.com/watch?v="
            maxLength={500}
            hint="From YouTube, Vimeo, Loom or any page with the video on it."
          />
        </div>
        <AddressNote url={v.url} from="the video's page" />
        {note && !capturing && (
          <p role="alert" className="text-caption text-danger">
            {note}
          </p>
        )}
        {ready && (capturing || !v.title) && (
          <CaptureButton capturing={capturing} captured={false} label="Get title" onClick={() => capture(v.url)} />
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <TextField label="Title" value={v.title} onChange={(title) => update({ title })} maxLength={120} />
        <TextField
          label="Length"
          value={v.length}
          onChange={(length) => update({ length })}
          placeholder="2:40"
          maxLength={20}
        />
      </div>
      <ImageField
        label="Cover"
        value={v.imageKey}
        onChange={(imageKey) => update({ imageKey })}
        hint="A still from the video works best. Without one, the title is shown large instead."
      />
      <TextArea
        label="What it shows"
        value={v.note}
        onChange={(text) => update({ note: text })}
        maxLength={300}
        rows={2}
      />
    </>
  );
}

export function LogoFields({ items, onChange }: Fields<Logo>) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={24}
      addLabel="Add a company"
      makeItem={() => logoSchema.parse({ id: newId() })}
      itemTitle={(l) => l.name || "New company"}
      render={(l, update) => (
        <>
          <TextField
            label="Company name"
            value={l.name}
            onChange={(name) => update({ name })}
            maxLength={60}
            hint="Shown when there's no logo, and read out to people who can't see it."
          />
          <ImageField
            label="Logo"
            value={l.imageKey}
            onChange={(imageKey) => update({ imageKey })}
            hint="A PNG with a clear background works best. If it is hard to see on your site, use the White tiles layout."
          />
          <div className="flex flex-col gap-1.5">
            <TextField
              label="Link (optional)"
              value={l.url}
              onChange={(url) => update({ url })}
              type="url"
              inputMode="url"
              placeholder="https://"
              maxLength={500}
            />
            <AddressNote url={l.url} from="their website" />
          </div>
        </>
      )}
    />
  );
}

export function NowFields({ items, onChange }: Fields<NowItem>) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={5}
      addLabel="Add something you're working on"
      makeItem={() => nowSchema.parse({ id: newId() })}
      itemTitle={(n) => n.title || "New entry"}
      render={(n, update) => (
        <>
          <TextField
            label="What"
            value={n.title}
            onChange={(title) => update({ title })}
            placeholder="Rebuilding refunds for small shops"
            maxLength={140}
          />
          <TextArea label="A line more" value={n.note} onChange={(note) => update({ note })} maxLength={300} rows={2} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Since"
              value={n.since}
              onChange={(since) => update({ since })}
              placeholder="March 2026"
              maxLength={40}
            />
            <div className="flex flex-col gap-1.5">
              <TextField
                label="Link (optional)"
                value={n.url}
                onChange={(url) => update({ url })}
                type="url"
                inputMode="url"
                placeholder="https://"
                maxLength={500}
              />
              <AddressNote url={n.url} from="the page" />
            </div>
          </div>
        </>
      )}
    />
  );
}

export function FaqFields({ items, onChange }: Fields<Faq>) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={12}
      addLabel="Add a question"
      makeItem={() => faqSchema.parse({ id: newId() })}
      itemTitle={(f) => f.question || "New question"}
      render={(f, update) => (
        <>
          <TextField
            label="Question"
            value={f.question}
            onChange={(question) => update({ question })}
            placeholder="How soon can you start?"
            maxLength={160}
          />
          <TextArea
            label="Answer"
            value={f.answer}
            onChange={(answer) => update({ answer })}
            maxLength={1000}
            rows={3}
          />
        </>
      )}
    />
  );
}
