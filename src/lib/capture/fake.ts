import type { Capturer } from "./types";

/** A 16×10 PNG in a light grey: what fake mode stores as every screenshot. */
const FAKE_SHOT = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAABAAAAAKCAIAAAAy3EnLAAAAFElEQVR42mO4efcGSYhhVMPQ1AAASTOY0FOfoNUAAAAASUVORK5CYII="),
  (c) => c.charCodeAt(0),
);

/** Fake mode (CORPFOLIO_FAKE_SERVICES=1): fixed results, no network, so browser tests need no keys. */
export const fakeCapturer: Capturer = {
  async page(url, { screenshot }) {
    if (url.hostname.startsWith("missing.")) return { ok: false, reason: "missing" };
    return {
      ok: true,
      value: {
        title: `Captured ${url.hostname}`,
        description: "A page captured in fake mode.",
        publisher: url.hostname,
        screenshot: screenshot ? FAKE_SHOT : null,
      },
    };
  },
  async repo(_owner, name) {
    if (name === "missing") return { ok: false, reason: "missing" };
    return {
      ok: true,
      value: { name, description: "A repository captured in fake mode.", languages: ["TypeScript", "CSS"] },
    };
  },
};
