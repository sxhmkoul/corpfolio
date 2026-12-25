import { describe, expect, it, vi } from "vitest";
import { designSchema } from "@/lib/profile/schema";
import { resolveTheme } from "@/components/site/themes";
import { ownerStyleText, readPreviewMessage, readPreviewReply } from "./preview-message";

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
      mark: false,
    });
    expect(readPreviewMessage(fromParent({ kind: "show", part: '"], body, [x="' }), page)).toBeNull();
    expect(readPreviewMessage(fromParent({ kind: "show" }), page)).toBeNull();
  });

  it("takes an order of sections, dropping anything that isn't one", () => {
    const keys = ["skills", '"], body, [x="', "projects", 4];
    expect(readPreviewMessage(fromParent({ kind: "order", keys }), page)).toEqual({
      kind: "order",
      keys: ["skills", "projects"],
    });
    expect(readPreviewMessage(fromParent({ kind: "order", keys: "skills" }), page)).toBeNull();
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

describe("readPreviewReply", () => {
  const frame = { name: "the preview frame" };
  const editor = { origin: page.origin, frame };
  const said = (data: unknown) => ({ origin: page.origin, source: frame, data });
  const at = { left: 10, top: 20, width: 90, height: 32 };

  it("reads what the preview frame says", () => {
    expect(readPreviewReply(said({ kind: "ready" }), editor)).toEqual({ kind: "ready" });
    expect(readPreviewReply(said({ kind: "pick", part: "hero" }), editor)).toEqual({ kind: "pick", part: "hero" });
    for (const after of ["projects", null])
      expect(readPreviewReply(said({ kind: "add", after, at }), editor)).toEqual({ kind: "add", after, at });
  });

  it("ignores another origin, another window and no frame", () => {
    const ready = said({ kind: "ready" });
    expect(readPreviewReply({ ...ready, origin: "https://evil.test" }, editor)).toBeNull();
    expect(readPreviewReply({ ...ready, source: { name: "another frame" } }, editor)).toBeNull();
    expect(readPreviewReply(ready, { ...editor, frame: null })).toBeNull();
  });

  it("ignores parts that don't exist and malformed messages", () => {
    for (const data of [
      null,
      "ready",
      { kind: "css", css: null },
      { kind: "pick", part: '"] > button, [x="' },
      { kind: "add", after: "hero", at },
      { kind: "add", after: "projects" },
      { kind: "add", after: "projects", at: { ...at, top: "20" } },
      { kind: "add", after: "projects", at: { ...at, left: NaN } },
    ])
      expect(readPreviewReply(said(data), editor)).toBeNull();
  });
});
