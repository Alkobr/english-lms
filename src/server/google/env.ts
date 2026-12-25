import "server-only";
import { z } from "zod";
import { publicEnv } from "@/lib/env";

const schema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(20).optional(),
  GOOGLE_CLIENT_ID: z.string().min(10).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(10).optional(),
});

/** Server-only secrets. Never prefixed NEXT_PUBLIC, never sent to the browser. */
export function serverEnv() {
  return schema.parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || undefined,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || undefined,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || undefined,
  });
}

/** Which settings are still missing for Google Calendar (names only, never values). */
export function missingGoogleSettings(): string[] {
  const env = serverEnv();
  return (["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SUPABASE_SECRET_KEY"] as const).filter((k) => !env[k]);
}

export function siteUrl(): string {
  return (publicEnv.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function redirectUri(): string {
  return `${siteUrl()}/api/google/oauth/callback`;
}

export const GOOGLE_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/calendar.app.created",
  "https://www.googleapis.com/auth/calendar.events.freebusy",
];
