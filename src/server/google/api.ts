import "server-only";
import { serverEnv } from "./env";
import type { EventBody, GoogleEvent } from "./events";

const CAL = "https://www.googleapis.com/calendar/v3";

export class GoogleError extends Error {
  constructor(
    public status: number,
    public reason: string,
  ) {
    super(`Google API ${status}: ${reason}`);
  }
  /** Access was revoked or the token expired (for example after 7 days in "Testing"). */
  get needsReauth() {
    return this.status === 401 || this.reason === "invalid_grant";
  }
}

async function readError(res: Response): Promise<GoogleError> {
  let reason = res.statusText;
  try {
    const body = (await res.json()) as { error?: string | { message?: string; errors?: { reason?: string }[] } };
    if (typeof body.error === "string") reason = body.error;
    else if (body.error) reason = body.error.errors?.[0]?.reason ?? body.error.message ?? reason;
  } catch {
    // keep the status text
  }
  return new GoogleError(res.status, reason);
}

export async function exchangeCode(code: string, codeVerifier: string, redirectUri: string) {
  const env = serverEnv();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      code_verifier: codeVerifier,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as { access_token: string; refresh_token?: string; expires_in: number; scope: string };
}

export async function refreshAccessToken(refreshToken: string) {
  const env = serverEnv();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as { access_token: string; expires_in: number };
}

export async function revokeToken(token: string) {
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST" }).catch(() => undefined);
}

export async function userEmail(accessToken: string): Promise<string> {
  const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw await readError(res);
  const body = (await res.json()) as { email?: string };
  return body.email ?? "";
}

async function call<T>(token: string, path: string, init: RequestInit & { ok404?: boolean } = {}): Promise<T | null> {
  const res = await fetch(`${CAL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (init.ok404 && (res.status === 404 || res.status === 410)) return null;
  if (!res.ok) throw await readError(res);
  if (res.status === 204) return null;
  return (await res.json()) as T;
}

export function createCalendar(token: string, summary: string, timeZone: string) {
  return call<{ id: string }>(token, "/calendars", { method: "POST", body: JSON.stringify({ summary, timeZone }) });
}

export function getCalendar(token: string, calendarId: string) {
  return call<{ id: string }>(token, `/calendars/${encodeURIComponent(calendarId)}`, { ok404: true });
}

export function insertEvent(token: string, calendarId: string, body: EventBody) {
  return call<GoogleEvent>(token, `/calendars/${encodeURIComponent(calendarId)}/events?sendUpdates=none`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Patch an event. With an ETag, Google refuses (412) if someone changed it since. */
export function patchEvent(token: string, calendarId: string, eventId: string, body: Partial<EventBody>, etag?: string | null) {
  return call<GoogleEvent>(token, `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}?sendUpdates=none`, {
    method: "PATCH",
    body: JSON.stringify(body),
    headers: etag ? { "If-Match": etag } : {},
    ok404: true,
  });
}

export function getEvent(token: string, calendarId: string, eventId: string) {
  return call<GoogleEvent>(token, `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`, { ok404: true });
}

export async function deleteEvent(token: string, calendarId: string, eventId: string) {
  await call(token, `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}?sendUpdates=none`, {
    method: "DELETE",
    ok404: true,
  });
}

export async function listEvents(
  token: string,
  calendarId: string,
  q: { syncToken?: string | null; timeMin?: string; pageToken?: string },
) {
  const params = new URLSearchParams({ maxResults: "250", showDeleted: "true", singleEvents: "true" });
  if (q.syncToken) params.set("syncToken", q.syncToken);
  else if (q.timeMin) params.set("timeMin", q.timeMin);
  if (q.pageToken) params.set("pageToken", q.pageToken);
  return (await call<{ items?: GoogleEvent[]; nextPageToken?: string; nextSyncToken?: string }>(
    token,
    `/calendars/${encodeURIComponent(calendarId)}/events?${params}`,
  ))!;
}

/** Busy blocks in the main calendar, for the overlap warning. Needs only the free/busy scope. */
export async function busyTimes(token: string, timeMin: string, timeMax: string) {
  const r = await call<{ calendars?: Record<string, { busy?: { start: string; end: string }[] }> }>(token, "/freeBusy", {
    method: "POST",
    body: JSON.stringify({ timeMin, timeMax, items: [{ id: "primary" }] }),
  });
  return r?.calendars?.primary?.busy ?? [];
}

export function watchEvents(token: string, calendarId: string, channel: { id: string; address: string; token: string }) {
  return call<{ resourceId: string; expiration?: string }>(token, `/calendars/${encodeURIComponent(calendarId)}/events/watch`, {
    method: "POST",
    body: JSON.stringify({ id: channel.id, type: "web_hook", address: channel.address, token: channel.token, params: { ttl: "604800" } }),
  });
}

export async function stopChannel(token: string, id: string, resourceId: string) {
  await call(token, "/channels/stop", { method: "POST", body: JSON.stringify({ id, resourceId }), ok404: true }).catch(() => undefined);
}
