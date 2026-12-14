import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/config";
import type { MediaStore } from "./types";
import { IMAGE_EXT, isMediaKey, mediaFolder, newMediaKey } from "./validate";

/** Supabase Storage. The bucket is public-read; only this server, with the secret key, writes to it. */
export const MEDIA_BUCKET = "media";

let client: SupabaseClient | null = null;
function bucket() {
  if (!client) {
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!key) throw new Error("SUPABASE_SECRET_KEY is not set.");
    client = createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client.storage.from(MEDIA_BUCKET);
}

export const supabaseMedia: MediaStore = {
  async put(ownerId, bytes, type) {
    const key = newMediaKey(ownerId, IMAGE_EXT[type]);
    const { error } = await bucket().upload(key, bytes, { contentType: type, upsert: false });
    if (error) throw new Error(`Couldn't store the image: ${error.message}`);
    return key;
  },
  async remove(keys) {
    const valid = keys.filter(isMediaKey);
    if (valid.length === 0) return;
    const { error } = await bucket().remove(valid);
    if (error) throw new Error(`Couldn't delete images: ${error.message}`);
  },
  async removeOwner(ownerId) {
    const owner = mediaFolder(ownerId);
    for (;;) {
      const { data, error } = await bucket().list(owner, { limit: 1000 });
      if (error) throw new Error(`Couldn't list images: ${error.message}`);
      if (!data || data.length === 0) return;
      await supabaseMedia.remove(data.map((f) => `${owner}/${f.name}`));
      if (data.length < 1000) return;
    }
  },
  url: (key) => `${supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${key}`,
};
