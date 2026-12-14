import { promises as fs } from "node:fs";
import { isSupabaseConfigured } from "@/lib/config";
import { localMediaPath } from "@/lib/media/local";
import { EXT_TYPES, type ImageExt } from "@/lib/media/validate";

/** Local mode only: serves stored images. In Supabase mode images come from Supabase Storage. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const file = isSupabaseConfigured() ? null : localMediaPath(key);
  if (!file) return new Response("Not found", { status: 404 });
  let bytes: Buffer;
  try {
    bytes = await fs.readFile(file);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const ext = key.slice(key.lastIndexOf(".") + 1) as ImageExt;
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": EXT_TYPES[ext],
      "X-Content-Type-Options": "nosniff",
      // A key is never reused for different bytes.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
