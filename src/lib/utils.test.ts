import { describe, expect, it } from "vitest";
import { buttonVariants } from "@/components/ui/button";
import { cn, TYPE_SCALE } from "./utils";

describe("cn", () => {
  it.each(TYPE_SCALE)("treats text-%s as a font size, not a colour", (size) => {
    const out = cn("text-white", `text-${size}`).split(" ");
    expect(out).toContain("text-white");
    expect(out).toContain(`text-${size}`);
  });

  it("still lets a later font size replace an earlier one", () => {
    expect(cn("text-small", "text-body")).toBe("text-body");
  });

  it("keeps white text on every primary button size", () => {
    for (const size of ["default", "sm", "lg"] as const) {
      expect(buttonVariants({ size }).split(" ")).toContain("text-primary-foreground");
    }
  });
});
