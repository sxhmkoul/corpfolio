import { describe, expect, it } from "vitest";
import { profileDataSchema, type ProfileData } from "./schema";
import { designReset, parseSiteLook, themeSwitch } from "./site-look";

const data = (input: object = {}): ProfileData => profileDataSchema.parse(input);

describe("theme switch and reset", () => {
  const styled = data({
    design: {
      colors: { bg: "#112233", ink: "#ffffff" },
      font: "fraunces",
      corners: "soft",
      density: "compact",
      headingWeight: "heavy",
    },
    customCss: { source: "a { color: red }", css: "a { color: red }", version: 1, enabled: true },
  });

  it("AE1: switching theme clears colours and font and keeps corners, spacing and heading weight", () => {
    const look = themeSwitch(styled.design, "ledger");
    expect(look.template).toBe("ledger");
    expect(look.design.colors).toEqual({});
    expect(look.design.font).toBeUndefined();
    expect(look.design).toMatchObject({ corners: "soft", density: "compact", headingWeight: "heavy" });
  });

  it("resetting clears every change", () => {
    const look = designReset("studio");
    expect(look.template).toBe("studio");
    expect(look.design).toEqual(data().design);
  });

  it("is a look the server accepts back for Undo, and refuses a made-up one", () => {
    expect(parseSiteLook({ template: "minimal", design: styled.design })).toEqual({
      template: "minimal",
      design: styled.design,
    });
    expect(parseSiteLook({ template: "nope", design: styled.design })).toBeNull();
    expect(parseSiteLook({ template: "minimal", design: { colors: { bg: "red; background:url(x)" } } })).toBeNull();
    expect(parseSiteLook(null)).toBeNull();
  });
});
