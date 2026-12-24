import { describe, expect, it } from "vitest";
import { counting } from "./counting";

const at = (value: string, progress: number) => counting(value)?.(progress);

describe("counting", () => {
  it("counts in the figure's own style, keeping what is around it", () => {
    expect(at("38%", 0.5)).toBe("19%");
    expect(at("$1.2M", 0.5)).toBe("$0.6M");
    expect(at("12,000+", 0.5)).toBe("6,000+");
    expect(at("₹1,20,00,000", 0.5)).toBe("₹60,00,000");
    expect(at("2400", 0.5)).toBe("1200");
  });

  it("ends on exactly what the owner wrote", () => {
    for (const v of ["38%", "₹1,20,00,000", "4.80", "x12"]) expect(at(v, 1)).toBe(v);
  });

  it.each(["24/7", "4.8 of 5", "2019", "Top ten", "", "1.234.567", "3,5", "0", "007", "9 to 2"])(
    "leaves %j alone",
    (value) => expect(counting(value)).toBeNull(),
  );
});
