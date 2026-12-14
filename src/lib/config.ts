/**
 * Corpfolio runs in two modes:
 * - Supabase mode, when the Supabase env vars are set (real accounts, hosted database).
 * - Local mode otherwise: one built-in account and a JSON file in .data/, for development.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** The domain shown in links, e.g. "corpfolio.app". */
export function displayHost() {
  return siteUrl().replace(/^https?:\/\//, "");
}
