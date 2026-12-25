import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/server/google/env";
import type { Database } from "@/types/database";

/**
 * Service-role client for the Google Calendar sync only. It bypasses Row Level Security, so it is
 * used solely on the server, after the caller is checked (staff session or a verified Google
 * notification), and only for the calendar tables and Vault helpers.
 */
export function createAdminClient() {
  const key = serverEnv().SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export type AdminClient = ReturnType<typeof createAdminClient>;
