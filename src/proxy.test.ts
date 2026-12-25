import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let dir: string;
let proxy: (req: NextRequest) => Promise<Response>;

const run = (p: string) => proxy(new NextRequest(new URL(p, "https://corpfolio.test")));

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "corpfolio-proxy-"));
  process.env.CORPFOLIO_DATA_DIR = dir;
  writeFileSync(
    path.join(dir, "db.json"),
    JSON.stringify({
      profiles: [
        { id: "p1", userId: "u1", username: "ananya-rao", published: true },
        { id: "p2", userId: "u2", username: "studio-kit", published: true },
        { id: "p3", userId: "u3", username: "quiet-one", published: false },
      ],
      usernameHistory: [
        { username: "ananya", userId: "u1", changedAt: "2026-12-01T00:00:00Z" },
        { username: "ananya-r", userId: "u1", changedAt: "2026-12-02T00:00:00Z" },
        { username: "gone-user", userId: "deleted", changedAt: "2026-12-02T00:00:00Z" },
        { username: "icon-studio", userId: "u2", changedAt: "2026-12-03T00:00:00Z" },
        { username: "old-quiet", userId: "u3", changedAt: "2026-12-03T00:00:00Z" },
      ],
      shareLinks: [
        { profileId: "p1", token: "abcdefghijkl" },
        { profileId: "p3", token: "quietlink123" },
      ],
      opens: [],
    }),
  );
  proxy = (await import("./proxy")).proxy;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("former addresses", () => {
  it("forwards a former address to the current one with a permanent redirect", async () => {
    const res = await run("/ananya");
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://corpfolio.test/ananya-rao");
  });

  it("keeps the rest of the path and the query", async () => {
    const link = await run("/ananya/s/abcdefghijkl?x=1");
    expect(link.status).toBe(308);
    expect(link.headers.get("location")).toBe("https://corpfolio.test/ananya-rao/s/abcdefghijkl?x=1");
    const pdf = await run("/ananya/resume.pdf");
    expect(pdf.headers.get("location")).toBe("https://corpfolio.test/ananya-rao/resume.pdf");
    const card = await run("/ananya/s/abcdefghijkl/card.png?v=1");
    expect(card.headers.get("location")).toBe("https://corpfolio.test/ananya-rao/s/abcdefghijkl/card.png?v=1");
    const vcf = await run("/ananya-r/contact.vcf");
    expect(vcf.headers.get("location")).toBe("https://corpfolio.test/ananya-rao/contact.vcf");
  });

  it("forwards every former address straight to the current one", async () => {
    expect((await run("/ananya-r")).headers.get("location")).toBe("https://corpfolio.test/ananya-rao");
  });

  it("answers not-found for a deleted account's former address and for unknown names", async () => {
    for (const p of ["/gone-user", "/nobody-here"]) {
      const res = await run(p);
      expect(res.status).not.toBe(308);
      expect(res.headers.get("x-middleware-rewrite")).toMatch(/\/not-found\/no\/such\/page$/);
    }
  });

  it("lets browsers keep a forward only briefly, since an owner can move back", async () => {
    expect((await run("/ananya")).headers.get("cache-control")).toBe("public, max-age=300");
  });

  it("forwards a former address that starts with 'icon', and 404s an unknown one", async () => {
    expect((await run("/icon-studio")).headers.get("location")).toBe("https://corpfolio.test/studio-kit");
    const unknown = await run("/iconic");
    expect(unknown.status).not.toBe(308);
    expect(unknown.headers.get("x-middleware-rewrite")).toMatch(/\/not-found\/no\/such\/page$/);
  });

  it("doesn't reveal the new address of a site that is turned off, but its private links still forward", async () => {
    for (const p of ["/old-quiet", "/old-quiet/resume.pdf", "/old-quiet/s/notatoken99"]) {
      const res = await run(p);
      expect(res.status).not.toBe(308);
      expect(res.headers.get("location")).toBeNull();
    }
    const link = await run("/old-quiet/s/quietlink123");
    expect(link.headers.get("location")).toBe("https://corpfolio.test/quiet-one/s/quietlink123");
    const card = await run("/old-quiet/s/quietlink123/card.png");
    expect(card.headers.get("location")).toBe("https://corpfolio.test/quiet-one/s/quietlink123/card.png");
  });

  it("leaves the signed-in area to the session check", async () => {
    const res = await run("/app/resume.pdf");
    expect(res.status).not.toBe(308);
  });

  it("serves the current address as usual", async () => {
    const res = await run("/ananya-rao");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
