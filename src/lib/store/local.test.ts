import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { emptyProfileData } from "@/lib/profile/schema";
import type { Store } from "./types";

let dir: string;
let store: Store;

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "corpfolio-store-"));
  process.env.CORPFOLIO_DATA_DIR = dir;
  // The data path is read when the module loads, so import after setting it.
  store = (await import("./local")).localStore;
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("localStore", () => {
  it("creates profiles unpublished and finds them by user and username", async () => {
    const p = await store.createProfile("u1", "ananya", emptyProfileData());
    expect(p.published).toBe(false);
    expect((await store.getProfileByUser("u1"))?.username).toBe("ananya");
    expect((await store.getProfileByUsername("ananya"))?.userId).toBe("u1");
    expect(await store.isUsernameTaken("ananya")).toBe(true);
    expect(await store.isUsernameTaken("ananya", "u1")).toBe(false);
  });

  it("keeps concurrent writes", async () => {
    await Promise.all([
      store.updateProfile("u1", { template: "studio" }),
      store.updateProfile("u1", { defaultView: "client" }),
      store.updateProfile("u1", { published: true }),
    ]);
    const p = await store.getProfileByUser("u1");
    expect(p).toMatchObject({ template: "studio", defaultView: "client", published: true });
  });

  it("turns a link off and back on, and counts opens", async () => {
    const link = await store.createShareLink("u1", {
      label: "Acme",
      view: "recruiter",
      showConfidential: false,
      expiresAt: null,
    });
    expect(link.token.length).toBeGreaterThanOrEqual(12);
    expect((await store.getShareLinkByToken(link.token))?.id).toBe(link.id);

    await store.recordOpen(link.id);
    await store.recordOpen(link.id);
    let [row] = await store.listShareLinks("u1");
    expect(row.openCount).toBe(2);
    expect(row.firstOpenedAt).not.toBeNull();

    await store.revokeShareLink("u1", link.id);
    [row] = await store.listShareLinks("u1");
    expect(row.revokedAt).not.toBeNull();

    await store.restoreShareLink("u1", link.id);
    [row] = await store.listShareLinks("u1");
    expect(row.revokedAt).toBeNull();
    expect(row.openCount).toBe(2);
  });

  it("does not let one owner turn off another owner's link", async () => {
    await store.createProfile("u2", "other", emptyProfileData());
    const theirs = await store.createShareLink("u2", {
      label: "Theirs",
      view: "client",
      showConfidential: false,
      expiresAt: null,
    });
    await store.revokeShareLink("u1", theirs.id);
    expect((await store.getShareLinkByToken(theirs.token))?.revokedAt).toBeNull();
  });

  it("deletes an account with its links and opens", async () => {
    await store.deleteAccountData("u1");
    expect(await store.getProfileByUser("u1")).toBeNull();
    expect(await store.listShareLinks("u1")).toEqual([]);
    expect(await store.getProfileByUser("u2")).not.toBeNull();
  });
});

describe("address history", () => {
  it("forwards a former address to the current one and keeps it taken for others", async () => {
    await store.createProfile("h1", "ananya", emptyProfileData());
    await store.changeUsername("h1", "ananya-rao");
    expect(await store.resolveFormerUsername("ananya")).toBe("ananya-rao");
    expect(await store.isUsernameTaken("ananya", "someone-else")).toBe(true);
    expect(await store.isUsernameTaken("ananya")).toBe(true);
    expect(await store.isUsernameTaken("ananya", "h1")).toBe(false);
  });

  it("refuses to give a former address to another account when it writes", async () => {
    await expect(store.createProfile("h2", "ananya", emptyProfileData())).rejects.toThrow(/taken/);
    await store.createProfile("h2", "someone", emptyProfileData());
    await expect(store.changeUsername("h2", "ananya")).rejects.toThrow(/taken/);
    await expect(store.changeUsername("h2", "ananya-rao")).rejects.toThrow(/taken/);
  });

  it("lets the owner move back, after which the newer address forwards", async () => {
    await store.changeUsername("h1", "ananya");
    expect(await store.resolveFormerUsername("ananya")).toBeNull();
    expect(await store.resolveFormerUsername("ananya-rao")).toBe("ananya");
    expect((await store.getProfileByUser("h1"))?.username).toBe("ananya");
  });

  it("forwards every former address straight to the latest, with no chain", async () => {
    await store.createProfile("h3", "aaa", emptyProfileData());
    await store.changeUsername("h3", "bbb");
    await store.changeUsername("h3", "ccc");
    expect(await store.resolveFormerUsername("aaa")).toBe("ccc");
    expect(await store.resolveFormerUsername("bbb")).toBe("ccc");
  });

  it("keeps former addresses reserved but stops forwarding them once the account is deleted", async () => {
    await store.deleteAccountData("h3");
    expect(await store.resolveFormerUsername("aaa")).toBeNull();
    expect(await store.isUsernameTaken("aaa", "anyone")).toBe(true);
    expect(await store.isUsernameTaken("bbb", "anyone")).toBe(true);
  });
});
