import { afterEach, describe, expect, it, vi } from "vitest";
import { profileDataSchema } from "@/lib/profile/schema";
import { ownerCssFor, SANITISER_VERSION, styledHref, wrapOwnerCss } from "./serve";

const withCss = (customCss: object) =>
  profileDataSchema.parse({
    customCss: {
      source: "a{color:red}",
      css: "a {\n  color: red;\n}",
      version: SANITISER_VERSION,
      enabled: true,
      ...customCss,
    },
  });

afterEach(() => vi.unstubAllEnvs());

describe("ownerCssFor", () => {
  it("serves saved, switched-on CSS", () => {
    expect(ownerCssFor(withCss({}), { cssOff: false })).toContain("color: red");
  });

  it("serves nothing with ?css=off", () => {
    expect(ownerCssFor(withCss({}), { cssOff: true })).toBeNull();
  });

  it("serves nothing when the owner switched it off", () => {
    expect(ownerCssFor(withCss({ enabled: false }), { cssOff: false })).toBeNull();
  });

  it("serves nothing when the operator switched custom CSS off everywhere", () => {
    vi.stubEnv("CORPFOLIO_CUSTOM_CSS", "off");
    expect(ownerCssFor(withCss({}), { cssOff: false })).toBeNull();
  });

  it("serves nothing saved under another sanitiser version", () => {
    expect(ownerCssFor(withCss({ version: SANITISER_VERSION + 1 }), { cssOff: false })).toBeNull();
    expect(ownerCssFor(profileDataSchema.parse({}), { cssOff: false })).toBeNull();
  });
});

describe("wrapOwnerCss", () => {
  it("puts owner CSS in its own layer, scoped to the site and stopping at the card", () => {
    expect(wrapOwnerCss("a { color: red }")).toBe(
      '@layer owner { @scope ([data-site-root]) to ([data-part="card"]) {\na { color: red }\n} }',
    );
  });
});

describe("styledHref", () => {
  it("drops css=off and keeps the rest", () => {
    expect(styledHref("/ananya", { css: "off", view: "client" })).toBe("/ananya?view=client");
    expect(styledHref("/ananya/s/tok", { css: "off" })).toBe("/ananya/s/tok");
  });
});

describe("a new profile", () => {
  it("has custom CSS on, so CSS an owner writes is served without finding a switch", () => {
    const fresh = profileDataSchema.parse({});
    expect(fresh.customCss.enabled).toBe(true);
    expect(ownerCssFor(fresh, { cssOff: false })).toBeNull(); // nothing saved, nothing served
  });
});
