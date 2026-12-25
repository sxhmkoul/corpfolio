import { describe, expect, it, vi } from "vitest";
import { designSchema } from "@/lib/profile/schema";
import { resolveTheme } from "@/components/site/themes";
import { isPreviewReady, ownerStyleText, readPreviewMessage } from "./preview-message";

vi.mock("@/lib/fonts", () => {
  const font = (v: string) => ({ variable: v, className: v });
  return {
    inter: font("f-inter"),
    newsreader: font("f-minimal"),
    syne: font("f-studio"),
    plexCondensed: font("f-ledger"),
  };
});

const parent = { name: "the editor" };
const page = { origin: "https://corpfolio.test", parent };
const fromParent = (data: unknown) => ({ origin: page.origin, source: parent, data });

describe("readPreviewMessage", () => {
  it("ignores a message from another origin", () => {
    const m = { ...fromParent({ kind: "css", css: "a { color: red }" }), origin: "https://evil.test" };
    expect(readPreviewMessage(m, page)).toBeNull();
  });

  it("ignores a message from a window other than the parent", () => {
    const m = { ...fromParent({ kind: "css", css: "a { color: red }" }), source: { name: "another frame" } };
    expect(readPreviewMessage(m, page)).toBeNull();
  });

  it("shows a part of the page it knows, and nothing it could be tricked into selecting", () => {
    expect(readPreviewMessage(fromParent({ kind: "show", part: "projects", play: true }), page)).toEqual({
      kind: "show",
      part: "projects",
      play: true,
    });
    expect(readPreviewMessage(fromParent({ kind: "show", part: '"], body, [x="' }), page)).toBeNull();
    expect(readPreviewMessage(fromParent({ kind: "show" }), page)).toBeNull();
  });

  it("turns a design into the variables the site would render with", () => {
    const design = designSchema.parse({ colors: { bg: "#112233" }, corners: "soft" });
    const update = readPreviewMessage(fromParent({ kind: "look", template: "ledger", design }), page);
    expect(update).toEqual({ kind: "look", theme: "ledger", vars: resolveTheme("ledger", design).vars });
    expect(update?.kind === "look" && update.vars["--site-bg"]).toBe("#112233");
  });

  it("ignores a design or theme the server would refuse", () => {
    const bad = { kind: "look", template: "minimal", design: { colors: { bg: "red; background:url(x)" } } };
    expect(readPreviewMessage(fromParent(bad), page)).toBeNull();
    expect(readPreviewMessage(fromParent({ kind: "look", template: "nope", design: {} }), page)).toBeNull();
  });

  it("passes CSS through, and null to show none", () => {
    expect(readPreviewMessage(fromParent({ kind: "css", css: "a { color: red }" }), page)).toEqual({
      kind: "css",
      css: "a { color: red }",
    });
    expect(readPreviewMessage(fromParent({ kind: "css", css: null }), page)).toEqual({ kind: "css", css: null });
  });

  it("ignores malformed messages and oversized CSS", () => {
    for (const data of [null, "css", 7, {}, { kind: "css" }, { kind: "css", css: 5 }, { kind: "other" }])
      expect(readPreviewMessage(fromParent(data), page)).toBeNull();
    expect(readPreviewMessage(fromParent({ kind: "css", css: "x".repeat(64 * 1024 + 1) }), page)).toBeNull();
  });
});

describe("ownerStyleText", () => {
  it("wraps a sheet in the owner layer and scope, and is empty for none", () => {
    expect(ownerStyleText("a { color: red }")).toBe(
      '@layer owner { @scope ([data-site-root]) to ([data-part="card"]) {\na { color: red }\n} }',
    );
    expect(ownerStyleText(null)).toBe("");
    expect(ownerStyleText("")).toBe("");
  });
});

describe("isPreviewReady", () => {
  const frame = { name: "the preview frame" };
  const editor = { origin: page.origin, frame };
  const ready = { origin: page.origin, source: frame, data: { kind: "ready" } };

  it("accepts the preview frame's own announcement", () => {
    expect(isPreviewReady(ready, editor)).toBe(true);
  });

  it("ignores another origin, another window, no frame, and other messages", () => {
    expect(isPreviewReady({ ...ready, origin: "https://evil.test" }, editor)).toBe(false);
    expect(isPreviewReady({ ...ready, source: { name: "another frame" } }, editor)).toBe(false);
    expect(isPreviewReady(ready, { ...editor, frame: null })).toBe(false);
    expect(isPreviewReady({ ...ready, data: { kind: "css", css: null } }, editor)).toBe(false);
    expect(isPreviewReady({ ...ready, data: null }, editor)).toBe(false);
  });
});
