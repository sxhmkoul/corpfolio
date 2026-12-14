import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { MediaStore } from "./types";

let dir: string;
let media: MediaStore;
let GET: (req: Request, ctx: { params: Promise<{ key: string[] }> }) => Promise<Response>;

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const get = (...key: string[]) => GET(new Request("http://x/media"), { params: Promise.resolve({ key }) });

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "corpfolio-media-"));
  process.env.CORPFOLIO_DATA_DIR = dir;
  writeFileSync(path.join(dir, "db.json"), '{"secret":true}');
  media = (await import("./local")).localMedia;
  GET = (await import("@/app/media/[...key]/route")).GET;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("localMedia", () => {
  it("stores an image and serves it at its media address with its type", async () => {
    const key = await media.put("owner-a", png, "image/png");
    expect(media.url(key)).toBe(`/media/${key}`);
    const res = await get(...key.split("/"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(png);
  });

  it("never lets one owner's upload replace another's", async () => {
    const a = await media.put("owner-a", png, "image/png");
    const b = await media.put("owner-b", png, "image/png");
    expect(a).not.toBe(b);
    expect(existsSync(path.join(dir, "uploads", a))).toBe(true);
    expect(existsSync(path.join(dir, "uploads", b))).toBe(true);
  });

  it("deletes named images, and every image of a deleted account", async () => {
    const keep = await media.put("owner-c", png, "image/png");
    const gone = await media.put("owner-d", png, "image/png");
    const gone2 = await media.put("owner-d", png, "image/png");
    await media.remove([gone]);
    expect(existsSync(path.join(dir, "uploads", gone))).toBe(false);
    await media.removeOwner("owner-d");
    expect(existsSync(path.join(dir, "uploads", gone2))).toBe(false);
    expect(existsSync(path.join(dir, "uploads", keep))).toBe(true);
  });

  it("returns not-found for paths outside the uploads folder", async () => {
    expect((await get("..", "db.json")).status).toBe(404);
    expect((await get("owner-a", "..", "..", "db.json")).status).toBe(404);
    expect((await get("owner-a", "missing0000.png")).status).toBe(404);
    expect(readFileSync(path.join(dir, "db.json"), "utf8")).toContain("secret");
  });
});
