import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { MediaStore } from "./types";
import { IMAGE_EXT, isMediaKey, mediaFolder, newMediaKey } from "./validate";

/** Development media: files in .data/uploads, served by /media/[...key]. */
const root = path.join(process.env.CORPFOLIO_DATA_DIR || path.join(process.cwd(), ".data"), "uploads");

/** The file for a key, or null for anything that is not a key this app makes. */
export function localMediaPath(key: string): string | null {
  return isMediaKey(key) ? path.join(root, ...key.split("/")) : null;
}

export const localMedia: MediaStore = {
  async put(ownerId, bytes, type) {
    const key = newMediaKey(ownerId, IMAGE_EXT[type]);
    const file = localMediaPath(key)!;
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes, { flag: "wx" }); // never overwrite
    return key;
  },
  async remove(keys) {
    await Promise.all(
      keys.map((k) => {
        const file = localMediaPath(k);
        return file ? fs.rm(file, { force: true }) : undefined;
      }),
    );
  },
  async removeOwner(ownerId) {
    await fs.rm(path.join(root, mediaFolder(ownerId)), { recursive: true, force: true });
  },
  url: (key) => `/media/${key}`,
};
