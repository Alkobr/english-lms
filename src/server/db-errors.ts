import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";

/** Maps a Postgres/PostgREST error to a translation key under "errors.*". Never leaks raw messages. */
export function dbErrorKey(error: PostgrestError | null | undefined): string {
  if (!error) return "generic";
  switch (error.code) {
    case "23505":
      return "duplicate";
    case "23503":
      return "inUse";
    case "23P01":
      return "overlap";
    case "23514":
      return "constraint";
    case "42501":
    case "PGRST301":
      return "forbidden";
    case "PGRST116":
      return "notFound";
    default:
      console.error("Database error", error.code, error.message);
      return "generic";
  }
}
