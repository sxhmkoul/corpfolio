import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { profileDataSchema, type ProfileRecord, type ShareLink } from "@/lib/profile/schema";
import { newToken } from "./token";
import type { NewShareLink, ProfilePatch, Store } from "./types";

/** Development store: everything in .data/db.json. Not for production. */

type Db = {
  profiles: ProfileRecord[];
  shareLinks: ShareLink[];
  opens: { linkId: string; openedAt: string }[];
};

// CORPFOLIO_DATA_DIR lets tests use a throwaway folder.
const file = path.join(process.env.CORPFOLIO_DATA_DIR || path.join(process.cwd(), ".data"), "db.json");
let queue: Promise<unknown> = Promise.resolve();

async function read(): Promise<Db> {
  try {
    const db = JSON.parse(await fs.readFile(file, "utf8")) as Db;
    db.profiles = db.profiles.map((p) => ({ ...p, data: profileDataSchema.parse(p.data) }));
    return db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return { profiles: [], shareLinks: [], opens: [] };
    throw err;
  }
}

/** Serialises writes so concurrent requests don't overwrite each other. */
function mutate<T>(fn: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await read();
    const result = fn(db);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(db, null, 2));
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

function ownProfile(db: Db, userId: string) {
  const p = db.profiles.find((x) => x.userId === userId);
  if (!p) throw new Error("Profile not found");
  return p;
}

export const localStore: Store = {
  async getProfileByUser(userId) {
    return (await read()).profiles.find((p) => p.userId === userId) ?? null;
  },
  async getProfileByUsername(username) {
    return (await read()).profiles.find((p) => p.username === username) ?? null;
  },
  async isUsernameTaken(username, exceptUserId) {
    return (await read()).profiles.some((p) => p.username === username && p.userId !== exceptUserId);
  },
  createProfile(userId, username, data) {
    return mutate((db) => {
      const now = new Date().toISOString();
      const record: ProfileRecord = {
        id: randomUUID(),
        userId,
        username,
        data,
        template: "minimal",
        defaultView: "recruiter",
        // Unpublished until the owner finishes the first-run checklist.
        published: false,
        createdAt: now,
        updatedAt: now,
      };
      db.profiles.push(record);
      return record;
    });
  },
  updateProfile(userId, patch: ProfilePatch) {
    return mutate((db) => {
      const p = ownProfile(db, userId);
      Object.assign(p, patch, { updatedAt: new Date().toISOString() });
      return p;
    });
  },
  deleteAccountData(userId) {
    return mutate((db) => {
      const p = db.profiles.find((x) => x.userId === userId);
      if (!p) return;
      const linkIds = new Set(db.shareLinks.filter((l) => l.profileId === p.id).map((l) => l.id));
      db.opens = db.opens.filter((o) => !linkIds.has(o.linkId));
      db.shareLinks = db.shareLinks.filter((l) => l.profileId !== p.id);
      db.profiles = db.profiles.filter((x) => x.id !== p.id);
    });
  },

  async listShareLinks(userId) {
    const db = await read();
    const p = db.profiles.find((x) => x.userId === userId);
    if (!p) return [];
    return db.shareLinks
      .filter((l) => l.profileId === p.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((l) => {
        const opens = db.opens
          .filter((o) => o.linkId === l.id)
          .map((o) => o.openedAt)
          .sort();
        return {
          ...l,
          openCount: opens.length,
          firstOpenedAt: opens[0] ?? null,
          lastOpenedAt: opens.at(-1) ?? null,
        };
      });
  },
  createShareLink(userId, input: NewShareLink) {
    return mutate((db) => {
      const p = ownProfile(db, userId);
      const link: ShareLink = {
        id: randomUUID(),
        profileId: p.id,
        token: newToken(),
        ...input,
        revokedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.shareLinks.push(link);
      return link;
    });
  },
  revokeShareLink(userId, linkId) {
    return mutate((db) => {
      const p = ownProfile(db, userId);
      const link = db.shareLinks.find((l) => l.id === linkId && l.profileId === p.id);
      if (link && !link.revokedAt) link.revokedAt = new Date().toISOString();
    });
  },
  restoreShareLink(userId, linkId) {
    return mutate((db) => {
      const p = ownProfile(db, userId);
      const link = db.shareLinks.find((l) => l.id === linkId && l.profileId === p.id);
      if (link) link.revokedAt = null;
    });
  },
  async getShareLinkByToken(token) {
    return (await read()).shareLinks.find((l) => l.token === token) ?? null;
  },
  recordOpen(linkId) {
    return mutate((db) => {
      db.opens.push({ linkId, openedAt: new Date().toISOString() });
    });
  },
};
