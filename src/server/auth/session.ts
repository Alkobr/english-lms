import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type StaffRole = Database["public"]["Enums"]["staff_role"];

export type CurrentStaff = {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  locale: Database["public"]["Enums"]["app_locale"];
};

type SessionState =
  | { kind: "signed_out" }
  | { kind: "not_staff"; email: string }
  | { kind: "staff"; staff: CurrentStaff };

/**
 * Reads and verifies the session once per request (Data Access Layer).
 * getClaims() verifies the JWT; the staff profile is read under RLS.
 */
export const getSessionState = cache(async (): Promise<SessionState> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return { kind: "signed_out" };

  const email = typeof claims.email === "string" ? claims.email : "";
  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("id, full_name, role, locale, is_active")
    .eq("id", claims.sub)
    .maybeSingle();

  if (!profile || !profile.is_active) return { kind: "not_staff", email };

  return {
    kind: "staff",
    staff: {
      id: profile.id,
      email,
      fullName: profile.full_name,
      role: profile.role,
      locale: profile.locale,
    },
  };
});

/** Use at the top of every protected page, layout and server action. */
export async function requireStaff(): Promise<CurrentStaff> {
  const state = await getSessionState();
  if (state.kind === "signed_out") redirect("/login");
  if (state.kind === "not_staff") redirect("/no-access");
  return state.staff;
}
