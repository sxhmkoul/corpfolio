import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string };

const LOCAL_USER: CurrentUser = { id: "local-user", email: "you@localhost" };

/** The signed-in user, or null. In local mode there is always one built-in user. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Who is asking is always per-request. Local mode reads no cookies, so say so
  // explicitly; otherwise owner-only routes would be prerendered at build time.
  await connection();
  if (!isSupabaseConfigured()) return LOCAL_USER;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
