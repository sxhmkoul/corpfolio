import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { cardLook } from "@/lib/card-look";
import { displayHost } from "@/lib/config";
import { cardDetails } from "@/lib/profile/format";
import type { CardStyle, ProfileData } from "@/lib/profile/schema";
import { QR_COLORS } from "@/lib/qr";

/** Everything printed on the front of the card, and where its QR leads. */
export type CardFront = {
  name: string;
  headline: string;
  /** The printed address line, e.g. "corpfolio.app/ananya". */
  host: string;
  /** Contact lines on the front; empty when the layout keeps them on the back. */
  details: string[];
  qrUrl: string;
  style: CardStyle;
};

/** The front of the owner's card, with exactly the details the card itself shows (phone only if shown). */
export function cardFront(data: ProfileData, opts: { username: string; qrUrl: string }): CardFront {
  const b = data.basics;
  return {
    name: b.name || opts.username,
    headline: b.headline,
    host: `${displayHost()}/${opts.username}`,
    details: data.card.layout === "minimal" ? [] : cardDetails(b).slice(0, 3),
    qrUrl: opts.qrUrl,
    style: data.card,
  };
}

/** A short hash of what the front shows. It goes in the image address, so a changed card gets a new address. */
export function cardVersion(front: CardFront): string {
  return createHash("sha256").update(JSON.stringify(front)).digest("hex").slice(0, 12);
}

export const CARD_IMAGE_SIZE = { width: 1200, height: 630 };

/** Like the card on screen, a long name steps down a size so two lines hold it. */
export function nameFontSize(name: string) {
  return name.length > 34 ? 58 : 76;
}

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
const fonts = Promise.all([
  font("Inter-Regular.ttf"),
  font("Inter-Bold.ttf"),
  font("Inter-ExtraBold.ttf"),
  font("Newsreader-Regular.ttf"),
  font("Newsreader-SemiBold.ttf"),
  font("IBMPlexSansCondensed-Regular.ttf"),
  font("IBMPlexSansCondensed-Bold.ttf"),
]);

/** Each card typeface: its family, and the weights its name, body and address line are set in. */
const FACE = {
  sans: { family: "Inter", name: 800, body: 400, strong: 700, tracking: -0.03 },
  serif: { family: "Newsreader", name: 600, body: 400, strong: 600, tracking: -0.01 },
  condensed: { family: "IBM Plex Sans Condensed", name: 700, body: 400, strong: 700, tracking: -0.01 },
} satisfies Record<CardStyle["font"], unknown>;

/** Two lines, then an ellipsis, like line-clamp-2 on screen. */
const clamp2 = { display: "block", lineClamp: 2, overflow: "hidden" } as const;
const oneLine = { display: "block", lineClamp: 1, overflow: "hidden" } as const;

/**
 * The front of the card at link-preview size (1200×630): the card's stock, typeface and layout,
 * square-cornered with its shadow, on a quiet surface. Used by the public and private preview routes.
 */
export async function renderCardImage(front: CardFront): Promise<ImageResponse> {
  const L = cardLook(front.style);
  const f = FACE[front.style.font];
  const qr = await QRCode.toString(front.qrUrl, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: QR_COLORS,
  });
  const [interRegular, interBold, interExtra, newsRegular, newsSemi, plexRegular, plexBold] = await fonts;

  const name = (
    <div
      style={{
        ...clamp2,
        fontSize: nameFontSize(front.name),
        fontWeight: f.name,
        lineHeight: 1.05,
        letterSpacing: `${f.tracking}em`,
      }}
    >
      {front.name}
    </div>
  );
  const headline = front.headline ? (
    <div style={{ ...clamp2, marginTop: 14, fontSize: 30, lineHeight: 1.3, color: L.muted }}>{front.headline}</div>
  ) : null;
  const qrTile = (px: number, tile: boolean) => (
    <div
      style={{ display: "flex", flexShrink: 0, padding: tile ? 12 : 0, background: tile ? "#ffffff" : "transparent" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`} width={px} height={px} />
    </div>
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#e7e7e5",
        fontFamily: f.family,
        fontWeight: f.body,
      }}
    >
      <div
        style={{
          width: 945,
          height: 540,
          display: "flex",
          flexDirection: "column",
          background: L.bg,
          color: L.ink,
          border: `2px solid ${L.edge === "transparent" ? L.bg : L.edge}`,
          boxShadow: "0 2px 4px rgba(0,0,0,0.08), 0 32px 70px -30px rgba(0,0,0,0.5)",
          padding: 56,
        }}
      >
        {front.style.layout === "minimal" ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            {name}
            {headline}
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {name}
              {headline}
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 32 }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  fontSize: 26,
                  lineHeight: 1.35,
                  minWidth: 0,
                  flex: 1,
                }}
              >
                {front.details.map((d) => (
                  <div key={d} style={{ ...oneLine, color: L.muted }}>
                    {d}
                  </div>
                ))}
                <div style={{ ...oneLine, fontWeight: f.strong }}>{front.host}</div>
              </div>
              {qrTile(L.qrTile ? 148 : 172, L.qrTile)}
            </div>
          </div>
        )}
      </div>
    </div>,
    {
      ...CARD_IMAGE_SIZE,
      fonts: [
        { name: "Inter", data: interRegular, weight: 400, style: "normal" },
        { name: "Inter", data: interBold, weight: 700, style: "normal" },
        { name: "Inter", data: interExtra, weight: 800, style: "normal" },
        { name: "Newsreader", data: newsRegular, weight: 400, style: "normal" },
        { name: "Newsreader", data: newsSemi, weight: 600, style: "normal" },
        { name: "IBM Plex Sans Condensed", data: plexRegular, weight: 400, style: "normal" },
        { name: "IBM Plex Sans Condensed", data: plexBold, weight: 700, style: "normal" },
      ],
    },
  );
}
