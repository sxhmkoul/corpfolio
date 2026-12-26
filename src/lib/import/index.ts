import "server-only";
import { claudeExtract } from "./claude";
import { fakeExtract } from "./fake";
import { geminiExtract } from "./gemini";
import type { ExtractResult } from "./reading";

const fake = () => process.env.CORPFOLIO_FAKE_SERVICES === "1";

/** The AI services that can read a PDF, as owners are told before they choose a file. */
export const READERS = {
  gemini: "Gemini, an AI service from Google",
  claude: "Claude, an AI service from Anthropic",
} as const;

/** Which service reads PDFs here: the one whose key is set, Gemini if both are. Null when import can't run. */
export function importReader(): keyof typeof READERS | null {
  if (process.env.GEMINI_API_KEY) return "gemini";
  return process.env.ANTHROPIC_API_KEY || fake() ? "claude" : null;
}

/** Reads a PDF into a profile extraction, or returns the fixed fake in fake mode. */
export function extractProfile(pdf: Uint8Array): Promise<ExtractResult> {
  if (fake()) return fakeExtract();
  return importReader() === "gemini" ? geminiExtract(pdf) : claudeExtract(pdf);
}

export { mergeImport } from "./map";
export { MAX_PDF_BYTES, importRefusal } from "./schema";
