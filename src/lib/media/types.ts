import type { ImageType } from "./validate";

/** Where uploaded images and captured screenshots live. One object per key: `<owner>/<random>.<ext>`. */
export type MediaStore = {
  /** Stores already-validated image bytes for this owner, under a new key unless given one, and returns the key. */
  put(ownerId: string, bytes: Uint8Array, type: ImageType, key?: string): Promise<string>;
  /** Deletes these objects. Missing ones are ignored. */
  remove(keys: string[]): Promise<void>;
  /** Deletes every object this owner has. */
  removeOwner(ownerId: string): Promise<void>;
  /** The public address of an object. */
  url(key: string): string;
};
