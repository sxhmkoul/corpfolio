import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { store } from "@/lib/store";
import type { ProfileRecord } from "./schema";

export const profileTag = (username: string) => `profile:${username}`;

/** A published profile by username, cached until the owner saves. */
export async function getPublishedProfile(username: string): Promise<ProfileRecord | null> {
  "use cache";
  cacheLife("days");
  cacheTag(profileTag(username));
  const p = await store.getProfileByUsername(username.toLowerCase());
  return p && p.published ? p : null;
}

/** Resolves a private link. Never cached: expiry and revocation must apply at once. */
export async function resolveShareLink(username: string, token: string) {
  const link = await store.getShareLinkByToken(token);
  if (!link) return { status: "missing" as const };
  const profile = await store.getProfileByUsername(username.toLowerCase());
  if (!profile || profile.id !== link.profileId) return { status: "missing" as const };
  if (link.revokedAt) return { status: "revoked" as const, profile };
  if (link.expiresAt && new Date(link.expiresAt) < new Date()) return { status: "expired" as const, profile };
  return { status: "ok" as const, profile, link };
}
