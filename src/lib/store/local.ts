import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { profileDataSchema, type ProfileRecord, type ShareLink } from "@/lib/profile/schema";
import { newToken } from "./token";
import { UsernameTakenError, type NewShareLink, type ProfilePatch, type Store } from "./types";

/** Development store: everything in .data/db.json. Not for production. */

type Db = {
  profiles: ProfileRecord[];
  /** Former addresses. Kept after the account is deleted, so nobody else can take them. */
  usernameHistory: { username: string; userId: string; changedAt: string }[];
  shareLinks: ShareLink[];
  opens: { linkId: string; openedAt: string }[];
  /** PDF import attempts, for the daily limit. Kept after the account is deleted. */
  imports: { userId: string; at: string }[];
};

// CORPFOLIO_DATA_DIR lets tests use a throwaway folder.
const file = path.join(process.env.CORPFOLIO_DATA_DIR || path.join(process.cwd(), ".data"), "db.json");
let queue: Promise<unknown> = Promise.resolve();

async function read(): Promise<Db> {
  try {
    const db = JSON.parse(await fs.readFile(file, "utf8")) as Db;
    db.profiles = db.profiles.map((p) => ({ ...p, data: profileDataSchema.parse(p.data) }));
    db.usernameHistory ??= [];
    db.imports ??= [];
    return db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return { profiles: [], usernameHistory: [], shareLinks: [], opens: [], imports: [] };
    }
    throw err;
  }
}

/** Swaps in the new contents whole, so a page loading during a save never reads half a file. */
async function replaceFile(contents: string) {
  const next = `${file}.${randomUUID()}.tmp`;
  await fs.writeFile(next, contents);
  for (let attempt = 1; ; attempt++) {
    try {
      return await fs.rename(next, file);
    } catch (err) {
      // Windows refuses the swap for a moment while another program has the file open.
      if (attempt === 10 || !["EPERM", "EACCES", "EBUSY"].includes((err as NodeJS.ErrnoException).code ?? "")) {
        await fs.rm(next, { force: true });
        throw err;
      }
      await new Promise((r) => setTimeout(r, 20 * attempt));
    }
  }
}

/** Serialises writes so concurrent requests don't overwrite each other. */
function mutate<T>(fn: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await read();
    const result = fn(db);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await replaceFile(JSON.stringify(db, null, 2));
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

function taken(db: Db, username: string, exceptUserId?: string) {
  return (
    db.profiles.some((p) => p.username === username && p.userId !== exceptUserId) ||
    db.usernameHistory.some((h) => h.username === username && h.userId !== exceptUserId)
  );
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
    return taken(await read(), username, exceptUserId);
  },
  createProfile(userId, username, data) {
    return mutate((db) => {
      if (taken(db, username, userId)) throw new UsernameTakenError(username);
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
  changeUsername(userId, username) {
    return mutate((db) => {
      const p = ownProfile(db, userId);
      if (p.username === username) return p;
      if (taken(db, username, userId)) throw new UsernameTakenError(username);
      const now = new Date().toISOString();
      db.usernameHistory = db.usernameHistory.filter((h) => h.username !== username);
      db.usernameHistory.push({ username: p.username, userId, changedAt: now });
      Object.assign(p, { username, updatedAt: now });
      return p;
    });
  },
  async resolveFormerUsername(username) {
    const db = await read();
    const former = db.usernameHistory.find((h) => h.username === username);
    return (former && db.profiles.find((p) => p.userId === former.userId)?.username) ?? null;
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

  recordImport(userId) {
    return mutate((db) => {
      // Only the last day matters for the limit; older entries are dropped as new ones arrive.
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      db.imports = db.imports.filter((i) => Date.parse(i.at) > dayAgo);
      db.imports.push({ userId, at: new Date().toISOString() });
    });
  },

  async countImportsSince(userId, since) {
    const db = await read();
    return db.imports.filter((i) => i.userId === userId && Date.parse(i.at) >= since.getTime()).length;
  },
};
