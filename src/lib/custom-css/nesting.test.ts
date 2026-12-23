import { describe, expect, it } from "vitest";
import { nestsDeeperThan } from "./nesting";

describe("nestsDeeperThan", () => {
  it("counts brackets of every kind together", () => {
    expect(nestsDeeperThan("a { b: c(d[e]) }", 3)).toBe(false);
    expect(nestsDeeperThan("a { b: c(d[e]) }", 2)).toBe(true);
  });

  it("does not count rules side by side, commented out or inside a string", () => {
    expect(nestsDeeperThan("a { b: c(1) } ".repeat(100), 2)).toBe(false);
    expect(nestsDeeperThan(`/* ${"a { b: c(1) ".repeat(100)} */ a { content: "${"{".repeat(100)}" }`, 2)).toBe(false);
  });

  // Each hides closing brackets where a careless count would believe them, so the real nesting looks shallow.
  it.each([
    ["a comment", "&{/*}*/"],
    ["a string", '&{"}"'],
    ["a string ended by a line break", '"\n&{'],
    ["a string continued over a Windows line break", '"\\\r\n}"&{'],
    ["an escaped quote", '\\"&{'],
    ["an escaped comment mark", "/\\*&{"],
    ["an unquoted url", "&{b:url(});"],
    ["a quote in an unquoted url", '&{b:url("});'],
    ["a comment mark in an unquoted url", "&{b:url(/*});"],
    ["an escaped url", "&{b:\\75 rl(/*});"],
    ["a comment inside parentheses", ":not(/*)*/a"],
  ])("is not fooled by %s", (_, unit) => {
    expect(nestsDeeperThan(unit.repeat(100), 16)).toBe(true);
  });
});
