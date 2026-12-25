import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireStaff } from "@/server/auth/session";
import { exchangeCode, GoogleError, userEmail } from "@/server/google/api";
import { GOOGLE_SCOPES, redirectUri, siteUrl } from "@/server/google/env";
import { completeConnection, runSync } from "@/server/google/sync";

const COOKIE = "google_oauth";

function back(result: string) {
  const res = NextResponse.redirect(`${siteUrl()}/settings?calendar=${result}#calendar`);
  res.cookies.set(COOKIE, "", { path: "/api/google/oauth", maxAge: 0 });
  return res;
}

function sameText(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Google sends the user back here. Checks state, swaps the code for tokens, saves them in Vault. */
export async function GET(request: NextRequest) {
  const staff = await requireStaff();
  const params = request.nextUrl.searchParams;
  if (params.get("error")) return back("denied");
  const [state, verifier] = (request.cookies.get(COOKIE)?.value ?? "").split(".");
  const code = params.get("code");
  if (!code || !state || !verifier || !sameText(state, params.get("state") ?? "")) return back("invalidState");

  try {
    const tokens = await exchangeCode(code, verifier, redirectUri());
    const granted = tokens.scope.split(" ");
    const needed = GOOGLE_SCOPES.filter((s) => s.includes("calendar"));
    if (!needed.every((s) => granted.includes(s))) return back("missingScopes");
    const email = await userEmail(tokens.access_token);
    await completeConnection({
      staffId: staff.id,
      email,
      refreshToken: tokens.refresh_token,
      accessToken: tokens.access_token,
      scopes: granted,
    });
  } catch (e) {
    console.error("Google connect failed", e instanceof GoogleError ? e.reason : e);
    return back(e instanceof GoogleError && e.reason === "no_refresh_token" ? "noRefreshToken" : "failed");
  }
  // First sync runs here; the page shows progress on reload.
  await runSync({ pull: true });
  return back("connected");
}
