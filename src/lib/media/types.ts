import type { ImageType } from "./validate";

/** Where uploaded images and captured screenshots live. One object per key: `<owner>/<random>.<ext>`. */
export type MediaStore = {
  /** Stores already-validated image bytes under a new key for this owner and returns the key. */
  put(ownerId: string, bytes: Uint8Array, type: ImageType): Promise<string>;
  /** Deletes these objects. Missing ones are ignored. */
  remove(keys: string[]): Promise<void>;
  /** Deletes every object this owner has. */
  removeOwner(ownerId: string): Promise<void>;
  /** The public address of an object. */
  url(key: string): string;
};
