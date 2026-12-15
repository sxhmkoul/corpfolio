import { designSchema, TEMPLATE_KEYS, type SiteDesign, type TemplateKey } from "./schema";

/**
 * The owner's site look and the pure rules for changing it. No server-only code, so the editor applies a
 * switch or reset on screen with the same function the server stores it with.
 */
/** A site's whole look: the starter theme and the owner's changes to it. What Undo puts back. */
export type SiteLook = { template: TemplateKey; design: SiteDesign };

/** The owner's changes to the starter theme, as the theme editor sends them. Invalid ones change nothing. */
export function parseDesign(input: unknown): SiteDesign | null {
  const parsed = designSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

/** An Undo request: a look this server could have stored, or null. */
export function parseSiteLook(input: unknown): SiteLook | null {
  const { template, design } = (input ?? {}) as Partial<Record<keyof SiteLook, unknown>>;
  const parsedDesign = parseDesign(design);
  if (!parsedDesign || !TEMPLATE_KEYS.includes(template as TemplateKey)) return null;
  return { template: template as TemplateKey, design: parsedDesign };
}

/**
 * Switching starter theme drops the colour and font changes, which belong to the old theme, and keeps the
 * choices that carry over: corners, spacing and heading weight. Custom CSS is never touched.
 */
export function themeSwitch(design: SiteDesign, template: TemplateKey): SiteLook {
  return { template, design: designSchema.parse({ ...design, colors: {}, font: undefined }) };
}

/** Back to the starter theme as it ships: every change cleared. */
export function designReset(template: TemplateKey): SiteLook {
  return { template, design: designSchema.parse({}) };
}
