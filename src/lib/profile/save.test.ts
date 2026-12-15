import { describe, expect, it } from "vitest";
import { profileDataSchema, type ProfileData } from "./schema";
import { contentSave, cssSave } from "./save";

const OWNER = "owner123";
const KEY_A = "owner123/aaaaaaaa11.png";
const KEY_B = "owner123/bbbbbbbb22.png";

const data = (input: object = {}): ProfileData => profileDataSchema.parse(input);

describe("contentSave", () => {
  it("keeps the stored card, design and custom CSS whatever the editor sends", () => {
    const stored = cssSave(
      data({ design: { corners: "soft" }, card: { stock: "navy" } }),
      { source: "a { color: red }", enabled: true },
      OWNER,
    );
    if (!stored.ok) throw new Error(stored.reason);
    const { data: saved } = contentSave(stored.data, data({ basics: { name: "New name" } }), OWNER);
    expect(saved.basics.name).toBe("New name");
    expect(saved.card.stock).toBe("navy");
    expect(saved.design.corners).toBe("soft");
    expect(saved.customCss.source).toBe("a { color: red }");
    expect(saved.customCss.css).toContain("color: red");
  });

  it("does not retire an image that only the stored CSS uses, even when the editor sends older CSS", () => {
    const before = cssSave(data(), { source: `a { background: url(/media/${KEY_A}) }`, enabled: true }, OWNER);
    if (!before.ok) throw new Error(before.reason);
    // An editor tab opened before the CSS save still holds the empty CSS.
    const { data: saved } = contentSave(before.data, data(), OWNER);
    expect(saved.retiredMedia.map((r) => r.key)).not.toContain(KEY_A);
  });
});

describe("cssSave", () => {
  it("stores the source, the sanitised CSS, its images and what it dropped", () => {
    const r = cssSave(
      data(),
      {
        source: `a { background: url(/media/${KEY_A}) }\nb { background: url(https://x.example/a.png) }`,
        enabled: true,
      },
      OWNER,
    );
    if (!r.ok) throw new Error(r.reason);
    expect(r.data.customCss).toMatchObject({ enabled: true, images: [KEY_A] });
    expect(r.data.customCss.diagnostics).toEqual([
      { line: 2, item: "background", reason: "Loads from another website" },
    ]);
    expect(r.data.customCss.version).toBeGreaterThan(0);
  });

  it("retires an image the CSS stops naming", () => {
    const first = cssSave(data(), { source: `a { background: url(/media/${KEY_A}) }`, enabled: true }, OWNER);
    if (!first.ok) throw new Error(first.reason);
    const second = cssSave(first.data, { source: `a { background: url(/media/${KEY_B}) }`, enabled: true }, OWNER);
    if (!second.ok) throw new Error(second.reason);
    expect(second.data.retiredMedia.map((r) => r.key)).toEqual([KEY_A]);
  });

  it("refuses CSS over 16 KiB and changes nothing", () => {
    const r = cssSave(data(), { source: "x".repeat(16 * 1024 + 1), enabled: true }, OWNER);
    expect(r).toMatchObject({ ok: false, reason: "Over the 16 KiB limit" });
  });

  it("keeps the text when switched off", () => {
    const r = cssSave(data(), { source: "a { color: red }", enabled: false }, OWNER);
    if (!r.ok) throw new Error(r.reason);
    expect(r.data.customCss).toMatchObject({ enabled: false, source: "a { color: red }" });
  });
});
