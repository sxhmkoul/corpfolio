/**
 * The Content-Security-Policy every page is sent with. It lets images, fonts and stylesheets load only from
 * Corpfolio itself and, when Supabase is set up, its public media storage: those are the only loads a
 * stylesheet can make, so owner CSS cannot pull anything from another website even if a rule slipped past
 * the save-time check. No script or default policy and no nonce, so cached and prerendered pages keep working.
 *
 * Imported by next.config.ts, so it uses no path aliases and reads its inputs as arguments.
 */
export function contentSecurityPolicy({ supabaseUrl, supabaseKey }: { supabaseUrl: string; supabaseKey: string }) {
  // Matches mediaUrl(): stored images come from Supabase only when both variables are set.
  const media = supabaseUrl && supabaseKey ? ` ${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/media/` : "";
  return [
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    `img-src 'self' data: blob:${media}`,
    "font-src 'self'",
    "style-src 'self' 'unsafe-inline'",
  ].join("; ");
}
