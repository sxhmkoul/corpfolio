import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { profileDataSchema, type ProfileRecord, type ShareLink } from "@/lib/profile/schema";
import { supabaseUrl } from "@/lib/config";
import { newToken } from "./token";
import type { ProfilePatch, Store } from "./types";

/**
 * Database access with the server-only secret key. It bypasses row-level
 * security, so every owner-scoped query filters by the signed-in user's id.
 * The tables have RLS on with no policies, so browser keys can't read them.
 */

let client: SupabaseClient | null = null;
function db() {
  if (!client) {
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!key) throw new Error("SUPABASE_SECRET_KEY is not set.");
    client = createClient(supabaseUrl, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

type ProfileRow = {
  id: string;
  user_id: string;
  username: string;
  data: unknown;
  template: ProfileRecord["template"];
  default_view: ProfileRecord["defaultView"];
  published: boolean;
  created_at: string;
  updated_at: string;
};

type LinkRow = {
  id: string;
  profile_id: string;
  token: string;
  label: string;
  view: ShareLink["view"];
  show_confidential: boolean;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

function toProfile(r: ProfileRow): ProfileRecord {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username,
    data: profileDataSchema.parse(r.data),
    template: r.template,
    defaultView: r.default_view,
    published: r.published,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function toLink(r: LinkRow): ShareLink {
  return {
    id: r.id,
    profileId: r.profile_id,
    token: r.token,
    label: r.label,
    view: r.view,
    showConfidential: r.show_confidential,
    expiresAt: r.expires_at,
    revokedAt: r.revoked_at,
    createdAt: r.created_at,
  };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

async function ownProfileId(userId: string) {
  const row = check(await db().from("profiles").select("id").eq("user_id", userId).maybeSingle());
  if (!row) throw new Error("Profile not found");
  return row.id as string;
}

export const supabaseStore: Store = {
  async getProfileByUser(userId) {
    const row = check(await db().from("profiles").select("*").eq("user_id", userId).maybeSingle());
    return row ? toProfile(row as ProfileRow) : null;
  },
  async getProfileByUsername(username) {
    const row = check(await db().from("profiles").select("*").eq("username", username).maybeSingle());
    return row ? toProfile(row as ProfileRow) : null;
  },
  async isUsernameTaken(username, exceptUserId) {
    let q = db().from("profiles").select("id").eq("username", username);
    if (exceptUserId) q = q.neq("user_id", exceptUserId);
    return (check(await q) ?? []).length > 0;
  },
  async createProfile(userId, username, data) {
    const row = check(
      await db().from("profiles").insert({ user_id: userId, username, data, published: false }).select("*").single(),
    );
    return toProfile(row as ProfileRow);
  },
  async updateProfile(userId, patch: ProfilePatch) {
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.username !== undefined) update.username = patch.username;
    if (patch.data !== undefined) update.data = patch.data;
    if (patch.template !== undefined) update.template = patch.template;
    if (patch.defaultView !== undefined) update.default_view = patch.defaultView;
    if (patch.published !== undefined) update.published = patch.published;
    const row = check(await db().from("profiles").update(update).eq("user_id", userId).select("*").single());
    return toProfile(row as ProfileRow);
  },
  async deleteAccountData(userId) {
    // share_links and link_opens cascade from profiles.
    check(await db().from("profiles").delete().eq("user_id", userId));
  },

  async listShareLinks(userId) {
    const profileId = await ownProfileId(userId);
    const links = check(
      await db()
        .from("share_links")
        .select("*, link_opens(opened_at)")
        .eq("profile_id", profileId)
        .order("created_at", { ascending: false }),
    ) as (LinkRow & { link_opens: { opened_at: string }[] })[];
    return links.map((l) => {
      const opens = l.link_opens.map((o) => o.opened_at).sort();
      return {
        ...toLink(l),
        openCount: opens.length,
        firstOpenedAt: opens[0] ?? null,
        lastOpenedAt: opens.at(-1) ?? null,
      };
    });
  },
  async createShareLink(userId, input) {
    const profileId = await ownProfileId(userId);
    const row = check(
      await db()
        .from("share_links")
        .insert({
          profile_id: profileId,
          token: newToken(),
          label: input.label,
          view: input.view,
          show_confidential: input.showConfidential,
          expires_at: input.expiresAt,
        })
        .select("*")
        .single(),
    );
    return toLink(row as LinkRow);
  },
  async revokeShareLink(userId, linkId) {
    const profileId = await ownProfileId(userId);
    check(
      await db()
        .from("share_links")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", linkId)
        .eq("profile_id", profileId)
        .is("revoked_at", null),
    );
  },
  async restoreShareLink(userId, linkId) {
    const profileId = await ownProfileId(userId);
    check(
      await db()
        .from("share_links")
        .update({ revoked_at: null })
        .eq("id", linkId)
        .eq("profile_id", profileId)
        .not("revoked_at", "is", null),
    );
  },
  async getShareLinkByToken(token) {
    const row = check(await db().from("share_links").select("*").eq("token", token).maybeSingle());
    return row ? toLink(row as LinkRow) : null;
  },
  async recordOpen(linkId) {
    check(await db().from("link_opens").insert({ share_link_id: linkId }));
  },
};
