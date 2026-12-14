import "server-only";
import { isSupabaseConfigured } from "@/lib/config";
import { localStore } from "./local";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

/**
 * Local mode keeps everything in one JSON file with a single built-in account.
 * It must never serve real users, so a production server refuses it unless
 * CORPFOLIO_LOCAL_MODE=1 says this is deliberate (end-to-end tests, demos).
 */
function pickStore(): Store {
  if (isSupabaseConfigured()) return supabaseStore;
  if (process.env.NODE_ENV === "production" && process.env.CORPFOLIO_LOCAL_MODE !== "1") {
    return refusingStore;
  }
  return localStore;
}

const refusal =
  "Corpfolio is running in production without Supabase. Set the Supabase env vars, or CORPFOLIO_LOCAL_MODE=1 for a throwaway demo.";

const refusingStore = new Proxy({} as Store, {
  get() {
    return () => Promise.reject(new Error(refusal));
  },
});

export const store: Store = pickStore();
export type { Store } from "./types";
