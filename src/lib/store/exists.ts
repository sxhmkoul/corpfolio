import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

/**
 * Cheap existence checks for proxy.ts, which runs before a page starts
 * streaming and so is the only place that can still answer with a real 404.
 * Deliberately free of "server-only" and the full store: proxy bundles stay small.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";

function supabase() {
  return createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

type LocalDb = {
  profiles: { id: string; userId: string; username: string; published: boolean }[];
  usernameHistory?: { username: string; userId: string }[];
  shareLinks: { profileId: string; token: string }[];
};

async function readLocal(): Promise<LocalDb> {
  const dir = process.env.CORPFOLIO_DATA_DIR || path.join(process.cwd(), ".data");
  try {
    return JSON.parse(await fs.readFile(path.join(dir, "db.json"), "utf8")) as LocalDb;
  } catch {
    return { profiles: [], shareLinks: [] };
  }
}

/** A published profile with this username exists. */
export async function publishedProfileExists(username: string): Promise<boolean> {
  if (supabaseUrl && secretKey) {
    const { count, error } = await supabase()
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("username", username)
      .eq("published", true);
    // On a database error, let the page decide rather than hide a real profile.
    return error ? true : (count ?? 0) > 0;
  }
  const db = await readLocal();
  return db.profiles.some((p) => p.username === username && p.published);
}

/** A share link with this token exists and belongs to this username (it may be turned off or expired). */
export async function shareLinkExists(username: string, token: string): Promise<boolean> {
  if (supabaseUrl && secretKey) {
    const { count, error } = await supabase()
      .from("share_links")
      .select("id, profiles!inner(username)", { count: "exact", head: true })
      .eq("token", token)
      .eq("profiles.username", username);
    return error ? true : (count ?? 0) > 0;
  }
  const db = await readLocal();
  const profile = db.profiles.find((p) => p.username === username);
  return Boolean(profile && db.shareLinks.some((l) => l.token === token && l.profileId === profile.id));
}

/** The current address of a former one, or null when the name is not a former address or its account is gone. */
export async function currentUsernameFor(former: string): Promise<string | null> {
  if (supabaseUrl && secretKey) {
    const history = await supabase().from("username_history").select("user_id").eq("username", former).maybeSingle();
    if (history.error || !history.data) return null;
    const profile = await supabase()
      .from("profiles")
      .select("username")
      .eq("user_id", history.data.user_id)
      .maybeSingle();
    return profile.data?.username ?? null;
  }
  const db = await readLocal();
  const owner = db.usernameHistory?.find((h) => h.username === former)?.userId;
  return (owner && db.profiles.find((p) => p.userId === owner)?.username) ?? null;
}
