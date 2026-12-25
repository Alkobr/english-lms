import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/session";
import { GOOGLE_SCOPES, missingGoogleSettings, redirectUri, serverEnv, siteUrl } from "@/server/google/env";

const OAUTH_COOKIE = "google_oauth";

/** Starts Google sign-in. State and PKCE verifier stay in a short-lived httpOnly cookie. */
export async function GET() {
  await requireStaff();
  if (missingGoogleSettings().length > 0) {
    return NextResponse.redirect(`${siteUrl()}/settings?calendar=notConfigured#calendar`);
  }
  const state = randomBytes(16).toString("hex");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: serverEnv().GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: siteUrl().startsWith("https://"),
    path: "/api/google/oauth",
    maxAge: 600,
  });
  return res;
}
