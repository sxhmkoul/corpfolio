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
      profiles: [{ id: "p1", userId: "u1", username: "ananya-rao", published: true }],
      usernameHistory: [
        { username: "ananya", userId: "u1", changedAt: "2026-12-01T00:00:00Z" },
        { username: "ananya-r", userId: "u1", changedAt: "2026-12-02T00:00:00Z" },
        { username: "gone-user", userId: "deleted", changedAt: "2026-12-02T00:00:00Z" },
      ],
      shareLinks: [{ profileId: "p1", token: "abcdefghijkl" }],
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
      expect(res.headers.get("x-middleware-rewrite")).toMatch(/\/not-found$/);
    }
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
