import { describe, expect, it } from "vitest";
import { cssBytes, imageUrl, insertAt, notSavedMessage, overLimit, usage } from "./panel";
import { sanitiseCss } from "./sanitise";
import { MAX_CSS_BYTES } from "./serve";

describe("custom CSS panel helpers", () => {
  it("counts bytes, not characters", () => {
    expect(cssBytes("abc")).toBe(3);
    expect(cssBytes("é")).toBe(2);
  });

  it("is over the limit only past 16 KiB", () => {
    expect(overLimit("x".repeat(MAX_CSS_BYTES))).toBe(false);
    expect(overLimit("x".repeat(MAX_CSS_BYTES + 1))).toBe(true);
  });

  it("reports usage in KiB", () => {
    expect(usage("")).toBe("0 KiB of 16 KiB");
    expect(usage("x".repeat(4300))).toBe("4.2 KiB of 16 KiB");
  });

  it("always says the site keeps the last saved sheet", () => {
    expect(notSavedMessage("Over the 16 KiB limit")).toBe(
      "Not saved: over the 16 KiB limit. Your site still uses the last saved version.",
    );
    expect(notSavedMessage("Couldn't check your CSS just now")).toBe(
      "Couldn't check your CSS just now. Your site still uses the last saved version.",
    );
  });

  it("inserts over the selection and puts the cursor after it", () => {
    expect(insertAt("a { b }", 4, 5, "c")).toEqual({ value: "a { c }", caret: 5 });
    expect(insertAt("abc", 99, 99, "!")).toEqual({ value: "abc!", caret: 4 });
  });

  it("names an uploaded image in a form the sanitiser accepts", () => {
    const key = "owner123/abcdefgh12.png";
    const r = sanitiseCss(`a { background-image: ${imageUrl(key)}; }`, "owner123");
    expect(r).toMatchObject({ ok: true, images: [key], diagnostics: [] });
  });
});
