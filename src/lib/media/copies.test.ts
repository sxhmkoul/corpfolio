import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import type { MediaStore } from "./types";
import { srcSetOf } from "./url";
import { isMediaKey, newMediaKey } from "./validate";

vi.mock("server-only", () => ({}));
const { withCopies } = await import("./copies");

function memory() {
  const files = new Map<string, Uint8Array>();
  const store: MediaStore = {
    put: async (owner, bytes, type, key = newMediaKey(owner, "png")) => (files.set(key, bytes), key),
    remove: async (keys) => keys.forEach((k) => files.delete(k)),
    removeOwner: async () => undefined,
    url: (key) => `/media/${key}`,
  };
  return { files, store: withCopies(store) };
}
const picture = async (width: number, height: number) =>
  new Uint8Array(
    await sharp({
      create: { width, height, channels: 3, background: "#888", noise: { type: "gaussian", mean: 128, sigma: 30 } },
    })
      .png()
      .toBuffer(),
  );

describe("withCopies", () => {
  it("stores a large picture lighter, with smaller copies the page can choose from", async () => {
    const { files, store } = memory();
    const original = await picture(2000, 1000);
    const key = await store.put("owner", original, "image/png");
    expect(files.get(key)!.byteLength).toBeLessThan(original.byteLength);
    expect([...files.keys()].every(isMediaKey)).toBe(true);
    const set = srcSetOf(`/media/${key}`)!.split(", ");
    expect(set.map((s) => s.split(" ")[1])).toEqual(["640w", "1280w", "2000w"]);
    for (const entry of set) {
      const [address, width] = entry.split(" ");
      const file = files.get(address!.replace("/media/", ""))!;
      expect((await sharp(file).metadata()).width).toBe(parseInt(width!));
    }
  });

  it("makes no copies of a small picture", async () => {
    const { files, store } = memory();
    const key = await store.put("owner", await picture(300, 200), "image/png");
    expect(files.size).toBe(1);
    expect(srcSetOf(`/media/${key}`)).toBeUndefined();
  });

  it("deletes the copies with their picture", async () => {
    const { files, store } = memory();
    await store.remove([await store.put("owner", await picture(2000, 1000), "image/png")]);
    expect(files.size).toBe(0);
  });

  it("stores a file it can't read as it came", async () => {
    const { files, store } = memory();
    const bytes = Uint8Array.from([1, 2, 3]);
    expect(files.get(await store.put("owner", bytes, "image/png"))).toEqual(bytes);
  });
});

describe("srcSetOf", () => {
  it("offers nothing for pictures stored before copies existed", () => {
    expect(srcSetOf("/media/owner/abcdefghijklmnop.webp")).toBeUndefined();
  });
});
