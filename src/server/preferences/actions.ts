"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/server/auth/session";

/** Persists the language in a cookie and, when signed in, on the staff profile. */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;

  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  const state = await getSessionState();
  if (state.kind === "staff") {
    const supabase = await createClient();
    await supabase.from("staff_profiles").update({ locale }).eq("id", state.staff.id);
  }
}
