import { describe, expect, it } from "vitest";
import { fitSize } from "./image";

describe("fitSize", () => {
  it("scales a large photo down to the longest side allowed, keeping its shape", () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 2560, height: 1920 });
    expect(fitSize(3000, 6000)).toEqual({ width: 1280, height: 2560 });
  });
  it("never enlarges, and never rounds a thin picture away", () => {
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitSize(10_000, 1)).toEqual({ width: 2560, height: 1 });
  });
});
