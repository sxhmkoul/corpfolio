import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { displayHost, siteUrl } from "@/lib/config";
import { statusLabel } from "@/lib/profile/format";
import { getPublishedProfile } from "@/lib/profile/public";
import { QR_COLORS } from "@/lib/qr";

export const alt = "Profile on Corpfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Inter-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/Inter-Bold.ttf")),
]);

/** Shortens text to fit a fixed box; the image renderer can't clamp lines itself. */
function clip(text: string, max: number) {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

/**
 * The card people see when the link is pasted into WhatsApp, LinkedIn or
 * Slack: the same near-black business card as the app, at poster size.
 */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const p = await getPublishedProfile(username);
  const name = clip(p?.data.basics.name || username, 48);
  // A long name takes three lines, so the headline gets two instead of three.
  const headline = clip(p?.data.basics.headline ?? "", name.length > 24 ? 64 : 100);
  const status = p ? statusLabel(p.data.basics) : "";
  const nameSize = name.length > 30 ? 60 : name.length > 20 ? 72 : 84;
  const qr = await QRCode.toString(`${siteUrl()}/${username}`, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: QR_COLORS,
  });
  const [regular, bold] = await fonts;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#f5f5f5",
        padding: 56,
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 48,
          background: "#171717",
          color: "#ffffff",
          borderRadius: 28,
          padding: "56px 56px 56px 64px",
        }}
      >
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.04, letterSpacing: -1 }}>{name}</div>
            {headline ? (
              <div style={{ marginTop: 20, fontSize: 32, lineHeight: 1.3, color: "rgba(255,255,255,0.82)" }}>
                {headline}
              </div>
            ) : null}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 28 }}>
            {status ? <span style={{ color: "rgba(255,255,255,0.82)" }}>{status}</span> : null}
            <span style={{ fontWeight: 700 }}>{`${displayHost()}/${username}`}</span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-end",
            width: 300,
            height: 300,
            padding: 22,
            background: "#ffffff",
            borderRadius: 16,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`} width={256} height={256} />
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
