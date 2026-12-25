import { expect, it, vi } from "vitest";
import { sanitiseCss } from "./sanitise";

vi.mock("lightningcss", () => ({
  transform: () => {
    throw new Error("parser fault");
  },
}));

it("refuses the sheet when the parser fails, rather than letting it through unchecked", () => {
  expect(sanitiseCss("a{color:red}", "owner123")).toEqual({
    ok: false,
    reason: "Couldn't check your CSS just now",
  });
});
