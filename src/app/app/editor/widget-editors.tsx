"use client";

import { mediaUrl } from "@/lib/media/url";
import { bookingUrl } from "@/lib/profile/format";
import {
  comparisonSchema,
  GALLERY_MAX,
  gallerySchema,
  type Booking,
  type Comparison,
  type GalleryImage,
} from "@/lib/profile/schema";
import { ListEditor, newId, TextArea, TextField, type ListChange } from "./fields";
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
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- stored image, any size */}
          <img src={mediaUrl(g.imageKey)} alt="" className="h-20 w-26 shrink-0 border border-rule object-cover" />
          <div className="min-w-0 flex-1">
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
        {b.url.trim() && !bookingUrl(b.url) && (
          <p role="alert" className="text-caption text-danger">
            That isn&apos;t a full web address yet. Copy the link from your booking page.
          </p>
        )}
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
