import { describe, expect, it } from "vitest";
import { profileDataSchema, type ProfileData } from "@/lib/profile/schema";
import { cardFront, cardVersion, nameFontSize, renderCardImage } from "./card-image";

const data = (patch: object = {}): ProfileData =>
  profileDataSchema.parse({
    basics: {
      name: "Ananya Rao",
      headline: "Product designer",
      email: "ananya@example.com",
      phone: "+91 98765 43210",
      showPhone: false,
      location: "Bengaluru",
      links: [{ id: "l1", label: "GitHub", url: "https://github.com/ananya" }],
    },
    ...patch,
  });
const front = (d: ProfileData) => cardFront(d, { username: "ananya", qrUrl: "https://corpfolio.test/ananya" });

describe("cardFront", () => {
  it("prints the phone in the preview only when the card shows it", () => {
    expect(front(data()).details).not.toContain("+91 98765 43210");
    const shown = data({ basics: { ...data().basics, showPhone: true } });
    expect(front(shown).details).toContain("+91 98765 43210");
  });

  it("prints the same contact lines as the card, in the same order", () => {
    expect(front(data()).details).toEqual(["ananya@example.com", "Bengaluru", "github.com/ananya"]);
  });

  it("prints no contact lines on the front of a QR-on-the-back card", () => {
    expect(front(data({ card: { layout: "minimal" } })).details).toEqual([]);
  });

  it("falls back to the address when the owner has no name yet", () => {
    expect(front(data({ basics: { name: "" } })).name).toBe("ananya");
  });
});

describe("cardVersion", () => {
  it("changes when the card stock changes, so new shares fetch the new image", () => {
    const before = cardVersion(front(data()));
    const after = cardVersion(front(data({ card: { stock: "navy" } })));
    expect(after).not.toBe(before);
    expect(before).toMatch(/^[a-z0-9]{8,}$/);
  });

  it("changes when the phone is shown or hidden", () => {
    const shown = data({ basics: { ...data().basics, showPhone: true } });
    expect(cardVersion(front(shown))).not.toBe(cardVersion(front(data())));
  });

  it("stays the same when nothing on the card changed", () => {
    expect(cardVersion(front(data({ skills: ["Figma"] })))).toBe(cardVersion(front(data())));
  });
});

describe("renderCardImage", () => {
  it("steps a long name down a size, like the card on screen", () => {
    expect(nameFontSize("Ananya Rao")).toBeGreaterThan(
      nameFontSize("Maximilian Alexander von Hohenzollern-Sigmaringen"),
    );
  });

  it("draws a 1200×630 PNG for a long name and headline", async () => {
    const long = data({
      basics: {
        ...data().basics,
        name: "Maximilian Alexander von Hohenzollern-Sigmaringen",
        headline: "Principal product designer for payments, lending and every risk system in between, across India",
      },
      card: { stock: "custom", custom: "#c9b8e8", font: "serif" },
    });
    const res = await renderCardImage(front(long));
    expect(res.headers.get("content-type")).toBe("image/png");
    const png = new Uint8Array(await res.arrayBuffer());
    expect([...png.slice(1, 4)].map((c) => String.fromCharCode(c)).join("")).toBe("PNG");
    const view = new DataView(png.buffer);
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([1200, 630]);
  }, 30_000);
});
