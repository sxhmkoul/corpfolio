import { describe, expect, it } from "vitest";
import { mediaUrl } from "@/lib/media/url";
import { CORPUS, OTHER_KEY, OWN_KEY, OWNER } from "./corpus";
import { MAX_CSS_BYTES, sanitiseCss } from "./sanitise";

const ok = (css: string) => {
  const r = sanitiseCss(css, OWNER);
  if (!r.ok) throw new Error(`rejected: ${r.reason}`);
  return r;
};

describe("sanitiseCss corpus", () => {
  it.each(CORPUS)("$name", ({ css, dropped, survives = [], absent = [] }) => {
    const r = ok(css);
    expect(r.diagnostics.map((d) => d.item)).toEqual(dropped);
    for (const s of survives) expect(r.css).toContain(s);
    for (const s of absent) expect(r.css).not.toContain(s);
  });

  it.each(CORPUS)("gives the same output when $name is sanitised again", ({ css }) => {
    const once = ok(css).css;
    expect(ok(once).css).toBe(once);
  });
});

describe("sanitiseCss", () => {
  it("keeps the owner's own image, rewritten to its stored address (AE4)", () => {
    const r = ok(`header { background: url(/media/${OWN_KEY}) }`);
    expect(r.css).toContain(`url("${mediaUrl(OWN_KEY)}")`);
    expect(r.images).toEqual([OWN_KEY]);
    expect(r.diagnostics).toEqual([]);
  });

  it("explains each drop in plain words with its line", () => {
    const r = ok(
      `a { color: red }\nbody { background: url(https://x.example/a.png) }\nb { background: url(/media/${OTHER_KEY}) }`,
    );
    expect(r.diagnostics).toEqual([
      { line: 2, item: "background", reason: "Loads from another website" },
      { line: 3, item: "background", reason: "Only your own uploaded images can be used" },
    ]);
  });

  it("reports a remote image on the first line as line 1", () => {
    const r = ok("body{background:url(https://x.example/a.png)}");
    expect(r.diagnostics).toEqual([{ line: 1, item: "background", reason: "Loads from another website" }]);
  });

  it("refuses CSS over 16 KiB without parsing it", () => {
    const r = sanitiseCss(`a{content:"${"x".repeat(MAX_CSS_BYTES)}"}`, OWNER);
    expect(r).toMatchObject({ ok: false, reason: "Over the 16 KiB limit" });
  });

  it("accepts exactly 16 KiB", () => {
    const filler = "/*" + "x".repeat(MAX_CSS_BYTES - 4 - "a{color:red}".length) + "*/";
    expect(sanitiseCss(filler + "a{color:red}", OWNER).ok).toBe(true);
  });

  it("reports CSS it can't read and keeps the rest", () => {
    const r = ok("a { color: blue }\nb { color red; width: 1px }");
    expect(r.diagnostics).toEqual([{ line: 2, item: "unreadable CSS", reason: "Not valid CSS" }]);
    expect(r.css).toContain("width: 1px");
  });

  it("stamps the sanitiser version", () => {
    expect(ok("a{color:red}").version).toBeGreaterThan(0);
  });
});
