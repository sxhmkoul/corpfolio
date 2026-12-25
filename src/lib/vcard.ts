import type { ProfileData } from "@/lib/profile/schema";
import { safeUrl } from "@/lib/profile/format";

/** vCard 3.0: the version iPhone and Android contacts both import reliably. */
export function buildVCard(data: ProfileData, pageUrl: string) {
  const b = data.basics;
  const esc = (v: string) =>
    v
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/([,;])/g, "\\$1");
  const parts = b.name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.pop()! : "";
  const first = parts.join(" ");
  const current = data.experience.find((e) => !e.end && !e.confidential);

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(b.name)}`,
    b.headline && `TITLE:${esc(current?.role || b.headline)}`,
    current?.company && `ORG:${esc(current.company)}`,
    b.email && `EMAIL;TYPE=INTERNET:${esc(b.email)}`,
    b.phone && b.showPhone && `TEL;TYPE=CELL:${esc(b.phone)}`,
    b.location && `ADR;TYPE=WORK:;;;${esc(b.location)};;;`,
    `URL:${esc(pageUrl)}`,
    ...b.links
      .map((l) => safeUrl(l.url))
      .filter(Boolean)
      .map((u) => `URL:${esc(u!)}`),
    b.headline && `NOTE:${esc(b.headline)}`,
    "END:VCARD",
  ].filter(Boolean);

  return lines.join("\r\n") + "\r\n";
}
