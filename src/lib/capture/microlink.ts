import "server-only";
import { MAX_IMAGE_BYTES } from "@/lib/media/validate";
import type { Captured, PageCapture } from "./types";

export const CAPTURE_TIMEOUT_MS = 15_000;

/** Microlink's free endpoint, or the keyed one when MICROLINK_API_KEY is set. */
function endpoint(): { base: string; headers: Record<string, string> } {
  const key = process.env.MICROLINK_API_KEY;
  return key
    ? { base: "https://pro.microlink.io/", headers: { "x-api-key": key } }
    : { base: "https://api.microlink.io/", headers: {} };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Screenshots are only fetched from Microlink's own hosts, never from an address in the reply. */
function isMicrolinkAsset(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && (u.hostname === "microlink.io" || u.hostname.endsWith(".microlink.io"));
  } catch {
    return false;
  }
}

async function download(url: string, signal: AbortSignal): Promise<Uint8Array | null> {
  const res = await fetch(url, { signal });
  if (!res.ok || !isMicrolinkAsset(res.url || url)) return null;
  const length = Number(res.headers.get("content-length") ?? 0);
  if (length > MAX_IMAGE_BYTES) return null;
  const bytes = new Uint8Array(await res.arrayBuffer());
  return bytes.byteLength > MAX_IMAGE_BYTES ? null : bytes;
}

/** Metadata, and optionally a 1280×800 screenshot, of a public page. Microlink fetches the page, not us. */
export async function microlinkPage(url: URL, opts: { screenshot: boolean }): Promise<Captured<PageCapture>> {
  const signal = AbortSignal.timeout(CAPTURE_TIMEOUT_MS);
  const { base, headers } = endpoint();
  const q = new URLSearchParams({ url: url.href, meta: "true" });
  if (opts.screenshot) {
    q.set("screenshot", "true");
    q.set("viewport.width", "1280");
    q.set("viewport.height", "800");
    q.set("viewport.deviceScaleFactor", "1");
  }
  try {
    const res = await fetch(`${base}?${q}`, { headers, signal });
    const body = (await res.json().catch(() => null)) as {
      status?: string;
      code?: string;
      data?: Record<string, unknown> & { screenshot?: { url?: unknown } };
    } | null;
    if (!body || body.status !== "success" || !body.data) {
      // Microlink reports a page that doesn't resolve as a client error on the target, not on us.
      const missing = body?.code === "EINVALURL" || body?.code === "EFAILEDLOOKUP" || res.status === 404;
      return { ok: false, reason: missing ? "missing" : "failed" };
    }
    const d = body.data;
    const shotUrl = d.screenshot?.url;
    const screenshot = opts.screenshot && isMicrolinkAsset(shotUrl) ? await download(shotUrl, signal) : null;
    return {
      ok: true,
      value: {
        title: text(d.title, 120),
        description: text(d.description, 300),
        publisher: text(d.publisher, 60),
        screenshot,
      },
    };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
