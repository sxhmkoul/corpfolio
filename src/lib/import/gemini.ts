import "server-only";
import { z } from "zod";
import { INSTRUCTIONS, REQUEST, type ExtractResult } from "./reading";
import { extractionSchema } from "./schema";

/** Google retires model names often, so GEMINI_MODEL can name another. This one is meant for reading documents. */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 120_000;
const RETRY_AFTER_MS = 1_500;

const responseJsonSchema = z.toJSONSchema(extractionSchema);
delete responseJsonSchema.$schema; // not among the schema fields Gemini lists

type Reply = {
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

/** Reads a résumé or LinkedIn PDF with Gemini and returns the structured profile it describes. */
export async function geminiExtract(pdf: Uint8Array): Promise<ExtractResult> {
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const ask = () =>
    fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      // The key goes in a header, never the address, which logs keep.
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: "application/pdf", data: Buffer.from(pdf).toString("base64") } },
              { text: REQUEST },
            ],
          },
        ],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema, maxOutputTokens: 16_000 },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  try {
    let res = await ask();
    if (res.status >= 500) {
      // Usually "overloaded", and gone a moment later.
      await new Promise((r) => setTimeout(r, RETRY_AFTER_MS));
      res = await ask();
    }
    if (!res.ok) {
      const error = await errorOf(res);
      // A PDF it can't open (encrypted, corrupt) is a bad request. So is a wrong key, which is ours to fix.
      if (res.status === 400 && !/api.?key/i.test(error)) return { ok: false, reason: "unreadable" };
      console.error(`PDF import: Gemini (${model}) answered ${res.status}: ${error}`);
      return { ok: false, reason: "failed" };
    }
    // Declined or cut off: no answer, or one that didn't come to its own end.
    const answer = ((await res.json()) as Reply).candidates?.[0];
    if (answer?.finishReason !== "STOP") return { ok: false, reason: "unreadable" };
    const text = (answer.content?.parts ?? []).map((p) => (p.thought ? "" : (p.text ?? ""))).join("");
    const parsed = extractionSchema.safeParse(asJson(text));
    return parsed.success ? { ok: true, extraction: parsed.data } : { ok: false, reason: "unreadable" };
  } catch (error) {
    console.error(`PDF import: couldn't reach Gemini: ${error instanceof Error ? error.name : "unknown error"}`);
    return { ok: false, reason: "failed" };
  }
}

function asJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Google's own words for what went wrong, without anything that looks like a key. */
async function errorOf(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: { status?: string; message?: string } } | null;
  const words = [body?.error?.status, body?.error?.message].filter(Boolean).join(": ") || res.statusText;
  return words.replace(/AIza[\w-]{10,}/g, "[key]").slice(0, 300);
}
