import { z } from "zod";

/**
 * What Claude extracts from a résumé or LinkedIn PDF. Every field is required so the structured
 * output is complete; anything the PDF doesn't state comes back as "" or []. Lengths and counts are
 * clipped to the profile's limits when mapped (map.ts), not here: the API ignores those constraints.
 */
export const extractionSchema = z.object({
  name: z.string(),
  headline: z.string().describe("Current title and focus in one line, e.g. 'Product designer for fintech'"),
  summary: z.string().describe("The person's own summary or about paragraph, as written; '' if there is none"),
  location: z.string().describe("City and country, as written"),
  email: z.string(),
  phone: z.string(),
  links: z
    .array(z.object({ label: z.string(), url: z.string() }))
    .describe("Personal site, LinkedIn, GitHub, portfolio"),
  experience: z.array(
    z.object({
      company: z.string(),
      role: z.string(),
      location: z.string(),
      start: z.string().describe("As written, e.g. 'Mar 2021' or '2021'"),
      end: z.string().describe("As written; '' if this is the current role"),
      bullets: z.array(z.string()).describe("Achievements and responsibilities, one per item, as written"),
    }),
  ),
  education: z.array(z.object({ school: z.string(), degree: z.string(), start: z.string(), end: z.string() })),
  skills: z.array(z.string()),
  certifications: z.array(z.object({ name: z.string(), issuer: z.string(), year: z.string() })),
  projects: z
    .array(z.object({ title: z.string(), role: z.string(), link: z.string(), summary: z.string() }))
    .describe("Named projects or case studies the PDF describes separately from jobs"),
});

export type Extraction = z.infer<typeof extractionSchema>;

/** The largest PDF accepted for import. Vercel refuses requests over 4.5 MB before they reach the app. */
export const MAX_PDF_BYTES = 4 * 1024 * 1024;
export const PDF_TOO_BIG = "PDFs can be up to 4 MB.";

/** Imports each owner may run in a rolling day: each one is a paid API call. */
export const DAILY_IMPORT_LIMIT = 10;

/** True when the bytes start with the PDF signature, whatever the file is called. */
export function isPdf(bytes: Uint8Array): boolean {
  const sig = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
  return bytes.byteLength >= sig.length && sig.every((b, i) => bytes[i] === b);
}

/**
 * The checks an import passes before the paid API call, in order. Returns what to tell the owner, or
 * null when it may go ahead. bytes is null when the file wasn't read (missing, or over the size
 * limit); usedToday is the owner's import count over the last day.
 */
export function importRefusal(input: {
  available: boolean;
  size: number;
  bytes: Uint8Array | null;
  usedToday: number;
}): string | null {
  if (!input.available) return "Import from PDF isn't set up on this server. Fill in your details instead.";
  if (input.size === 0) return "Choose a PDF to import.";
  if (input.size > MAX_PDF_BYTES) return PDF_TOO_BIG;
  if (!input.bytes || !isPdf(input.bytes)) {
    return "That file isn't a PDF. Export your résumé or LinkedIn profile as a PDF and try again.";
  }
  if (input.usedToday >= DAILY_IMPORT_LIMIT) {
    return `You've imported ${DAILY_IMPORT_LIMIT} PDFs today. Try again tomorrow, or fill in your details by hand.`;
  }
  return null;
}
