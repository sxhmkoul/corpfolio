import "server-only";
import QRCode from "qrcode";
import { displayHost } from "@/lib/config";
import { cardDetails } from "@/lib/profile/format";
import type { ProfileData } from "@/lib/profile/schema";
import { QR_COLORS } from "@/lib/qr";
import type { SiteContext } from "./types";

/** The business card a site's contact section shows, with its QR leading to qrUrl. Phone only if shown. */
export async function siteCard(data: ProfileData, username: string, qrUrl: string): Promise<SiteContext["card"]> {
  const qrSvg = await QRCode.toString(qrUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: QR_COLORS });
  return { qrSvg, host: `${displayHost()}/${username}`, details: cardDetails(data.basics) };
}
