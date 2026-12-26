import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { INSTRUCTIONS, REQUEST, type ExtractResult } from "./reading";
import { extractionSchema } from "./schema";

/** Reads a résumé or LinkedIn PDF with Claude and returns the structured profile it describes. */
export async function claudeExtract(pdf: Uint8Array): Promise<ExtractResult> {
  // The key comes from ANTHROPIC_API_KEY; the PDF exists only in this request's memory.
  const client = new Anthropic({ timeout: 120_000, maxRetries: 1 });
  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      // A request a safety classifier declines is retried server-side on the recommended model.
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(extractionSchema) },
      system: INSTRUCTIONS,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: { type: "base64", media_type: "application/pdf", data: Buffer.from(pdf).toString("base64") },
            },
            { type: "text", text: REQUEST },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens")
      return { ok: false, reason: "unreadable" };
    const parsed = response.parsed_output;
    return parsed ? { ok: true, extraction: parsed } : { ok: false, reason: "unreadable" };
  } catch (error) {
    // A PDF the API can't open (encrypted, corrupt) comes back as a bad request.
    if (error instanceof Anthropic.BadRequestError) return { ok: false, reason: "unreadable" };
    // Any other API error (network, rate limit, server) is ours, not the file's.
    if (error instanceof Anthropic.APIError) return { ok: false, reason: "failed" };
    // The SDK throws a plain AnthropicError when the reply isn't valid output, e.g. cut off.
    if (error instanceof Anthropic.AnthropicError) return { ok: false, reason: "unreadable" };
    return { ok: false, reason: "failed" };
  }
}
