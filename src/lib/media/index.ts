import "server-only";
import { isSupabaseConfigured } from "@/lib/config";
import { withCopies } from "./copies";
import { localMedia } from "./local";
import { supabaseMedia } from "./supabase";
import type { MediaStore } from "./types";

/** Same rule as the data store: Supabase when configured, local files otherwise. */
export const media: MediaStore = withCopies(isSupabaseConfigured() ? supabaseMedia : localMedia);
export type { MediaStore } from "./types";
