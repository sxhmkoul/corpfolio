import { describe, expect, it } from "vitest";
import { profileDataSchema, type ProfileData } from "./schema";
import { contentSave, cssSave, cssSwitch } from "./save";

const OWNER = "owner123";
const KEY_A = "owner123/aaaaaaaa11.png";
const KEY_B = "owner123/bbbbbbbb22.png";

const data = (input: object = {}): ProfileData => profileDataSchema.parse(input);

describe("contentSave", () => {
  it("keeps the stored card, design and custom CSS whatever the editor sends", () => {
    const stored = cssSave(data({ design: { corners: "soft" }, card: { stock: "navy" } }), "a { color: red }", OWNER);
    if (!stored.ok) throw new Error(stored.reason);
    const { data: saved } = contentSave(stored.data, data({ basics: { name: "New name" } }), OWNER);
    expect(saved.basics.name).toBe("New name");
    expect(saved.card.stock).toBe("navy");
    expect(saved.design.corners).toBe("soft");
    expect(saved.customCss.source).toBe("a { color: red }");
    expect(saved.customCss.css).toContain("color: red");
  });

  it("keeps the last working email when a broken one arrives, and lets the owner clear it", () => {
    const stored = data({ basics: { email: "ananya@example.com" } });
    const after = (email: string) => contentSave(stored, data({ basics: { email } }), OWNER).data.basics.email;
    expect(after("ananya@exam")).toBe("ananya@example.com");
    expect(after("")).toBe("");
    expect(after("new@example.com")).toBe("new@example.com");
  });

  it("does not retire an image that only the stored CSS uses, even when the editor sends older CSS", () => {
    const before = cssSave(data(), `a { background: url(/media/${KEY_A}) }`, OWNER);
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
      `a { background: url(/media/${KEY_A}) }\nb { background: url(https://x.example/a.png) }`,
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
    const first = cssSave(data(), `a { background: url(/media/${KEY_A}) }`, OWNER);
    if (!first.ok) throw new Error(first.reason);
    const second = cssSave(first.data, `a { background: url(/media/${KEY_B}) }`, OWNER);
    if (!second.ok) throw new Error(second.reason);
    expect(second.data.retiredMedia.map((r) => r.key)).toEqual([KEY_A]);
  });

  it("refuses CSS over 16 KiB and changes nothing", () => {
    const r = cssSave(data(), "x".repeat(16 * 1024 + 1), OWNER);
    expect(r).toMatchObject({ ok: false, reason: "Over the 16 KiB limit" });
  });

  it("keeps the switch as it is stored", () => {
    const r = cssSave(cssSwitch(data(), false), "a { color: red }", OWNER);
    if (!r.ok) throw new Error(r.reason);
    expect(r.data.customCss).toMatchObject({ enabled: false, source: "a { color: red }" });
  });

  // A record the schema refuses would fail on every later read, taking the owner's editor and site with it.
  it.each([
    ["hundreds of dropped rules", "@a{}\n".repeat(250)],
    ["hundreds of remote images", "a{background:url(//x.example/a)}\n".repeat(400)],
    ["a very long name", `@${"x".repeat(300)}{}`],
    ["deep nesting", "@media screen{".repeat(1000)],
    ["nesting that grows when laid out", ("a{".repeat(15) + "b{top:0}c{top:1px}" + "}".repeat(15)).repeat(200)],
  ])("never stores a record that can't be read back: %s", (_, source) => {
    const r = cssSave(data(), source, OWNER);
    if (r.ok) expect(profileDataSchema.safeParse(r.data).success).toBe(true);
    else expect(r.reason).toMatch(/^(Nested more|Too long)/);
  });
});

describe("cssSwitch", () => {
  it("changes only whether the sheet is served", () => {
    const saved = cssSave(data(), "a { color: red }", OWNER);
    if (!saved.ok) throw new Error(saved.reason);
    const off = cssSwitch(saved.data, false);
    expect(off).toEqual({ ...saved.data, customCss: { ...saved.data.customCss, enabled: false } });
    expect(cssSwitch(off, true)).toEqual(saved.data);
  });
});
