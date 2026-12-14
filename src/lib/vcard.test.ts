import { describe, expect, it } from "vitest";
import { profileDataSchema } from "@/lib/profile/schema";
import { buildVCard } from "./vcard";

const base = {
  basics: {
    name: "Ananya Rao",
    headline: "Product designer",
    email: "ananya@example.com",
    phone: "+91 98765 43210",
    location: "Bengaluru, India",
    links: [
      { id: "l1", label: "GitHub", url: "github.com/ananya" },
      { id: "l2", label: "Bad", url: "javascript:alert(1)" },
    ],
  },
  experience: [{ id: "e1", company: "Razorpay", role: "Senior designer" }],
};

describe("buildVCard", () => {
  const card = buildVCard(profileDataSchema.parse(base), "https://corpfolio.app/ananya");
  const lines = card.split("\r\n");

  it("is a vCard 3.0 with CRLF line endings", () => {
    expect(lines[0]).toBe("BEGIN:VCARD");
    expect(lines[1]).toBe("VERSION:3.0");
    expect(card.endsWith("END:VCARD\r\n")).toBe(true);
    expect(card).not.toMatch(/[^\r]\n/);
  });

  it("splits the name and uses the current role and company", () => {
    expect(lines).toContain("N:Rao;Ananya;;;");
    expect(lines).toContain("FN:Ananya Rao");
    expect(lines).toContain("TITLE:Senior designer");
    expect(lines).toContain("ORG:Razorpay");
  });

  it("escapes commas and semicolons", () => {
    expect(lines).toContain("ADR;TYPE=WORK:;;;Bengaluru\\, India;;;");
  });

  it("leaves the phone out unless the owner shows it", () => {
    expect(card).not.toContain("TEL");
    const shown = buildVCard(
      profileDataSchema.parse({ ...base, basics: { ...base.basics, showPhone: true } }),
      "https://corpfolio.app/ananya",
    );
    expect(shown).toContain("TEL;TYPE=CELL:+91 98765 43210");
  });

  it("includes the page and safe links only", () => {
    expect(lines).toContain("URL:https://corpfolio.app/ananya");
    expect(lines).toContain("URL:https://github.com/ananya");
    expect(card).not.toContain("javascript");
  });

  it("never names a confidential employer", () => {
    const secret = buildVCard(
      profileDataSchema.parse({
        ...base,
        experience: [{ id: "e1", company: "Stealth Bank", role: "Lead", confidential: true }],
      }),
      "https://corpfolio.app/ananya",
    );
    expect(secret).not.toContain("Stealth Bank");
  });

  it("keeps a one-word name as the first name", () => {
    const solo = buildVCard(profileDataSchema.parse({ basics: { name: "Ananya" } }), "https://x.test/a");
    expect(solo).toContain("N:;Ananya;;;");
  });
});
