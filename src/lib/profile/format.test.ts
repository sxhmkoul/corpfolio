import { describe, expect, it } from "vitest";
import { initials, prettyUrl, safeUrl } from "./format";

describe("safeUrl", () => {
  it("adds https to bare domains", () => {
    expect(safeUrl("github.com/ananya")).toBe("https://github.com/ananya");
  });

  it("keeps http and https links", () => {
    expect(safeUrl("http://example.com")).toBe("http://example.com/");
    expect(safeUrl(" https://example.com/a?b=1 ")).toBe("https://example.com/a?b=1");
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,<script>",
    "vbscript:x",
    "file:///etc/passwd",
  ])("drops the unsafe link %s", (u) => {
    expect(safeUrl(u)).toBeNull();
  });

  it("drops empty and malformed values", () => {
    expect(safeUrl("")).toBeNull();
    expect(safeUrl("   ")).toBeNull();
    expect(safeUrl("https://")).toBeNull();
  });
});

describe("display helpers", () => {
  it("prettyUrl strips the scheme, www and trailing slash", () => {
    expect(prettyUrl("https://www.ananya.design/")).toBe("ananya.design");
  });

  it("initials uses up to two words", () => {
    expect(initials("Ananya Rao")).toBe("AR");
  });
});
