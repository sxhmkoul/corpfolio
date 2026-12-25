import { afterEach, describe, expect, it, vi } from "vitest";
import { validateImage } from "@/lib/media/validate";
import { capturableUrl, githubRepo } from "./address";
import { fakeCapturer } from "./fake";
import { githubRepoDetails, topLanguages } from "./github";
import { microlinkPage } from "./microlink";

vi.mock("server-only", () => ({}));

const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAABAAAAAKCAIAAAAy3EnLAAAAFElEQVR42mO4efcGSYhhVMPQ1AAASTOY0FOfoNUAAAAASUVORK5CYII="),
  (c) => c.charCodeAt(0),
);
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** Stubs fetch with one handler per call, in order, and records the addresses asked for. */
function stubFetch(...handlers: ((url: string) => Response | Promise<Response>)[]) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = String(input);
      calls.push(url);
      const h = handlers.shift();
      if (!h) throw new Error(`unexpected fetch ${url}`);
      const res = await h(url);
      Object.defineProperty(res, "url", { value: url });
      return res;
    }),
  );
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("capturableUrl", () => {
  it.each(["https://ananya.design", "http://shop.example.co/path?q=1", "https://github.com/a/b"])("accepts %s", (u) => {
    expect(capturableUrl(u)).not.toBeNull();
  });
  it.each([
    "ftp://files.example.co",
    "javascript:alert(1)",
    "http://localhost:3000",
    "http://127.0.0.1",
    "http://[::1]/",
    "http://10.0.0.5/admin",
    "http://intranet/",
    "http://printer.local",
    "https://user:pass@site.co",
    "not a url",
  ])("rejects %s", (u) => {
    expect(capturableUrl(u)).toBeNull();
  });
});

describe("githubRepo", () => {
  it("reads owner and name from repository addresses", () => {
    expect(githubRepo(new URL("https://github.com/vercel/next.js"))).toEqual({ owner: "vercel", name: "next.js" });
    expect(githubRepo(new URL("https://www.github.com/a/b.git/"))).toEqual({ owner: "a", name: "b" });
    expect(githubRepo(new URL("https://github.com/a/b/tree/main/src"))).toEqual({ owner: "a", name: "b" });
  });
  it("is null for anything that isn't one repository", () => {
    expect(githubRepo(new URL("https://github.com/vercel"))).toBeNull();
    expect(githubRepo(new URL("https://gitlab.com/a/b"))).toBeNull();
  });
});

describe("microlinkPage", () => {
  it("returns the title and a stored-ready screenshot of a live site", async () => {
    const calls = stubFetch(
      () =>
        json({
          status: "success",
          data: {
            title: "Ananya Rao",
            description: "Design",
            publisher: "ananya.design",
            screenshot: { url: "https://iad.microlink.io/abc.png" },
          },
        }),
      () => new Response(PNG, { headers: { "content-type": "image/png" } }),
    );
    const r = await microlinkPage(new URL("https://ananya.design"), { screenshot: true });
    expect(r.ok && r.value.title).toBe("Ananya Rao");
    expect(r.ok && r.value.screenshot && validateImage(r.value.screenshot).ok).toBe(true);
    expect(calls[0]).toMatch(/^https:\/\/api\.microlink\.io\/\?url=https%3A%2F%2Fananya\.design/);
    expect(calls[0]).toContain("screenshot=true");
  });

  it("uses the keyed endpoint when a key is set, without putting the key in the address", async () => {
    vi.stubEnv("MICROLINK_API_KEY", "secret-key");
    const calls = stubFetch(() => json({ status: "success", data: { title: "x" } }));
    await microlinkPage(new URL("https://ananya.design"), { screenshot: false });
    expect(calls[0]).toMatch(/^https:\/\/pro\.microlink\.io\//);
    expect(calls[0]).not.toContain("secret-key");
  });

  it("never downloads a screenshot from a host other than Microlink's", async () => {
    const calls = stubFetch(() =>
      json({ status: "success", data: { title: "x", screenshot: { url: "https://evil.example.net/a.png" } } }),
    );
    const r = await microlinkPage(new URL("https://ananya.design"), { screenshot: true });
    expect(r.ok && r.value.screenshot).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("reports a failure, without throwing, when Microlink times out", async () => {
    stubFetch(() => Promise.reject(new DOMException("The operation timed out.", "TimeoutError")));
    expect(await microlinkPage(new URL("https://slow.example.co"), { screenshot: true })).toEqual({
      ok: false,
      reason: "failed",
    });
  });

  it("reports a page that doesn't resolve as missing", async () => {
    stubFetch(() => json({ status: "fail", code: "EFAILEDLOOKUP", data: {} }, 400));
    expect(await microlinkPage(new URL("https://nothing-here.co"), { screenshot: false })).toEqual({
      ok: false,
      reason: "missing",
    });
  });
});

describe("githubRepoDetails", () => {
  it("keeps the description and the top three languages by size", async () => {
    stubFetch(
      () => json({ name: "ledger-voice", description: "Spoken amounts to entries.", private: false }),
      () => json({ CSS: 900, TypeScript: 52000, Kotlin: 31000, Shell: 40, Go: 1200 }),
    );
    expect(await githubRepoDetails("ananya", "ledger-voice")).toEqual({
      ok: true,
      value: {
        name: "ledger-voice",
        description: "Spoken amounts to entries.",
        languages: ["TypeScript", "Kotlin", "Go"],
      },
    });
  });

  it("reports a missing or private repository as missing", async () => {
    stubFetch(() => json({ message: "Not Found" }, 404));
    expect(await githubRepoDetails("ananya", "secret")).toEqual({ ok: false, reason: "missing" });
  });

  it("sends the token only when one is configured", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    stubFetch(
      () => json({ name: "a" }),
      () => json({}),
    );
    await githubRepoDetails("a", "b");
    const init = vi.mocked(fetch).mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("orders languages by bytes and ignores junk", () => {
    expect(topLanguages({ A: 1, B: 3, C: "x", D: 2, E: 0 })).toEqual(["B", "D", "A"]);
  });
});

describe("fake mode", () => {
  it("returns a fixed, valid screenshot without any network call", async () => {
    const calls = stubFetch();
    const r = await fakeCapturer.page(new URL("https://ananya.design"), { screenshot: true });
    expect(r.ok && r.value.screenshot && validateImage(r.value.screenshot).ok).toBe(true);
    expect(calls).toHaveLength(0);
  });
});
