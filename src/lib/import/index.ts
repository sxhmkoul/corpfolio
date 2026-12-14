import "server-only";
import { claudeExtract, type ExtractResult } from "./claude";
import { fakeExtract } from "./fake";

const fake = () => process.env.CORPFOLIO_FAKE_SERVICES === "1";

/** Whether PDF import can run here: an API key is configured, or fake mode is on. */
export function importAvailable(): boolean {
  return fake() || Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Reads a PDF into a profile extraction: Claude, or the fixed fake in fake mode. */
export function extractProfile(pdf: Uint8Array): Promise<ExtractResult> {
  return fake() ? fakeExtract() : claudeExtract(pdf);
}

export { mergeImport } from "./map";
export { MAX_PDF_BYTES, importRefusal } from "./schema";
