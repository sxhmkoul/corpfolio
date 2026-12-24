import "server-only";
import sharp from "sharp";
import { COPY_WIDTHS } from "./url";
import type { MediaStore } from "./types";
import { IMAGE_EXT, copyKeys, newMediaKey, type ImageType } from "./validate";

/** A photo in the file sizes a page needs. Anything already smaller than its re-encoded self is kept as it came. */
async function prepare(bytes: Uint8Array, type: ImageType) {
  const { width = 0, pages = 1, orientation = 1 } = await sharp(bytes).metadata();
  if (!width || pages > 1) return null; // moving pictures would lose all but their first frame
  const webp = await sharp(bytes).rotate().webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const smaller = webp.data.byteLength < bytes.byteLength || orientation > 1;
  return {
    main: smaller ? { bytes: new Uint8Array(webp.data), type: "image/webp" as const } : { bytes, type },
    width: webp.info.width,
    copy: async (w: number) =>
      new Uint8Array(await sharp(bytes).rotate().resize({ width: w }).webp({ quality: 78 }).toBuffer()),
  };
}

/**
 * A store that keeps smaller copies beside each large picture, so a phone never downloads the full one. The
 * copies are named after the picture, so nothing else has to know about them, and they are deleted with it.
 */
export function withCopies(store: MediaStore): MediaStore {
  return {
    ...store,
    async put(ownerId, bytes, type) {
      const ready = await prepare(bytes, type).catch(() => null);
      if (!ready) return store.put(ownerId, bytes, type); // not something sharp can read: keep it whole
      const { main, width, copy } = ready;
      const key = newMediaKey(ownerId, IMAGE_EXT[main.type], width);
      const copies = copyKeys(key);
      try {
        await Promise.all(copies.map(async (k, i) => store.put(ownerId, await copy(COPY_WIDTHS[i]!), "image/webp", k)));
        return await store.put(ownerId, main.bytes, main.type, key);
      } catch (e) {
        await store.remove(copies).catch(() => undefined);
        throw e;
      }
    },
    remove: (keys) => store.remove(keys.flatMap((k) => [k, ...copyKeys(k)])),
  };
}
