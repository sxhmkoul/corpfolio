import { describe, expect, it } from "vitest";
import { profileDataSchema } from "@/lib/profile/schema";
import {
  MAX_IMAGE_BYTES,
  MEDIA_GRACE_MS,
  isMediaKey,
  mediaKeysIn,
  newMediaKey,
  retireMedia,
  unusedMedia,
  validateImage,
} from "./validate";

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const webp = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38]);
const text = (s: string) => new TextEncoder().encode(s);

describe("validateImage", () => {
  it.each([
    ["PNG", png, "image/png", "png"],
    ["JPEG", jpeg, "image/jpeg", "jpg"],
    ["WebP", webp, "image/webp", "webp"],
  ])("accepts a %s by its bytes", (_, bytes, type, ext) => {
    expect(validateImage(bytes)).toEqual({ ok: true, type, ext });
  });

  it.each([
    ["SVG", text('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
    ["HTML", text("<!doctype html><script>alert(1)</script>")],
    ["GIF", text("GIF89a......")],
    ["empty", new Uint8Array()],
  ])("rejects %s bytes, whatever the file is called", (_, bytes) => {
    const r = validateImage(bytes);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/PNG, JPEG or WebP/);
  });

  it("rejects an image over 5 MB", () => {
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(png);
    const r = validateImage(big);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/5 MB/);
  });
});

describe("media keys", () => {
  it("names each object by owner and a random id", () => {
    const a = newMediaKey("local-user", "png");
    const b = newMediaKey("local-user", "png");
    expect(a).toMatch(/^local-user\/[A-Za-z0-9_-]+\.png$/);
    expect(a).not.toBe(b);
    expect(isMediaKey(a)).toBe(true);
  });

  it.each(["../db.json", "local-user/../../db.json", "local-user/x.svg", "a/b/c.png", "/etc/passwd", ""])(
    "refuses %s as a media key",
    (k) => {
      expect(isMediaKey(k)).toBe(false);
    },
  );

  const withMedia = profileDataSchema.parse({
    projects: [
      { id: "p1", kind: "site", imageKey: "u/aaaaaaaaaa.png", shotKey: "u/bbbbbbbbbb.jpg" },
      { id: "p2", kind: "writeup", images: ["u/cccccccccc.webp", "u/dddddddddd.png"] },
    ],
    writing: [{ id: "w1", imageKey: "u/eeeeeeeeee.png" }],
  });

  it("counts the pictures widgets hold as in use", () => {
    const widgets = profileDataSchema.parse({
      gallery: [{ id: "g", imageKey: "u/gallery000.png" }],
      compare: [{ id: "c", beforeKey: "u/before0000.png", afterKey: "u/after00000.png" }],
      video: [{ id: "v", imageKey: "u/cover00000.png" }],
      logos: [{ id: "l", imageKey: "u/logo000000.png" }],
    });
    expect(mediaKeysIn(widgets).sort()).toEqual([
      "u/after00000.png",
      "u/before0000.png",
      "u/cover00000.png",
      "u/gallery000.png",
      "u/logo000000.png",
    ]);
  });

  it("finds every stored image a profile uses", () => {
    expect(mediaKeysIn(withMedia).sort()).toEqual([
      "u/aaaaaaaaaa.png",
      "u/bbbbbbbbbb.jpg",
      "u/cccccccccc.webp",
      "u/dddddddddd.png",
      "u/eeeeeeeeee.png",
    ]);
  });

  it("lists the images a removed project or writing item leaves behind", () => {
    const after = profileDataSchema.parse({ ...withMedia, projects: [withMedia.projects[1]], writing: [] });
    expect(unusedMedia(withMedia, after, "u").sort()).toEqual([
      "u/aaaaaaaaaa.png",
      "u/bbbbbbbbbb.jpg",
      "u/eeeeeeeeee.png",
    ]);
  });

  it("lists an image the owner replaced", () => {
    const after = profileDataSchema.parse({
      ...withMedia,
      projects: [{ ...withMedia.projects[0], imageKey: "u/ffffffffff.png" }, withMedia.projects[1]],
    });
    expect(unusedMedia(withMedia, after, "u")).toEqual(["u/aaaaaaaaaa.png"]);
  });

  it("never lists another owner's image, even if a saved profile named it", () => {
    const before = profileDataSchema.parse({ projects: [{ id: "p1", imageKey: "victim/aaaaaaaaaa.png" }] });
    const after = profileDataSchema.parse({ projects: [] });
    expect(unusedMedia(before, after, "attacker")).toEqual([]);
  });
});

describe("pictures a site's design uses", () => {
  const data = profileDataSchema.parse({
    site: {
      hero: { image: "u/portrait0.png" },
      sections: [{ key: "skills", surface: "plain", image: "u/backdrop0.png" }],
    },
  });
  it("counts as in use, even while its section shows another background", () => {
    expect(mediaKeysIn(data).sort()).toEqual(["u/backdrop0.png", "u/portrait0.png"]);
  });
});

describe("retireMedia", () => {
  const t0 = Date.parse("2026-12-15T10:00:00Z");
  const before = profileDataSchema.parse({
    projects: [{ id: "p1", kind: "site", imageKey: "u/aaaaaaaaaa.png" }],
  });
  const removed = profileDataSchema.parse({ projects: [] });

  it("keeps a dropped image aside instead of deleting it at once", () => {
    expect(retireMedia(before, removed, "u", t0)).toEqual({
      retired: [{ key: "u/aaaaaaaaaa.png", at: new Date(t0).toISOString() }],
      expired: [],
    });
  });

  it("brings an image back when Undo, or a tab opened earlier, names it again", () => {
    const { retired } = retireMedia(before, removed, "u", t0);
    const restored = { ...before, retiredMedia: retired };
    expect(retireMedia({ ...removed, retiredMedia: retired }, restored, "u", t0 + 3000)).toEqual({
      retired: [],
      expired: [],
    });
  });

  it("deletes an image kept aside for longer than a day", () => {
    const { retired } = retireMedia(before, removed, "u", t0);
    const later = { ...removed, retiredMedia: retired };
    expect(retireMedia(later, later, "u", t0 + MEDIA_GRACE_MS + 1)).toEqual({
      retired: [],
      expired: ["u/aaaaaaaaaa.png"],
    });
  });

  it("never deletes another owner's image, even if the record names it", () => {
    const forged = profileDataSchema.parse({ retiredMedia: [{ key: "victim/aaaaaaaaaa.png", at: "2000-01-01" }] });
    expect(retireMedia(forged, forged, "attacker", t0)).toEqual({ retired: [], expired: [] });
  });
});
