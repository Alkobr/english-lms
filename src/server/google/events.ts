import { createHash } from "node:crypto";

/**
 * Pure rules for the Google Calendar sync (no network, no database), so they can be unit tested.
 * Rules R1–R11 from the approved plan, in short:
 * - The app owns the content (title, place, link). Changes to them in Google are overwritten.
 * - A time moved in Google is accepted for a scheduled session (it becomes "moved by hand").
 * - A session deleted in Google is cancelled in the app, unless it is locked (completed, no-show,
 *   or attendance recorded); then the app keeps it and records a conflict.
 * - If both sides changed, the app wins and Google's version is kept for review.
 * - No invitations, no phone numbers, notes or assessment results in events.
 */

export type SessionForEvent = {
  id: string;
  starts_at: string;
  ends_at: string;
  time_zone: string;
  status: string;
  session_type: string;
  title: string | null;
  location: string | null;
  meeting_url: string | null;
  student_name: string | null;
  group_code: string | null;
  group_name: string | null;
  category_name_en: string | null;
};

export type GoogleEvent = {
  id: string;
  etag?: string;
  status?: string;
  summary?: string;
  location?: string;
  updated?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  extendedProperties?: { private?: Record<string, string> };
};

/** Google event ids use base32hex (0-9, a-v). A UUID's hex digits fit, so the id is fixed per session. */
export function eventIdFor(sessionId: string): string {
  return `lms${sessionId.replace(/-/g, "").toLowerCase()}`;
}

export function sessionIdFromEvent(e: GoogleEvent): string | null {
  const fromProp = e.extendedProperties?.private?.lmsSessionId;
  if (fromProp) return fromProp;
  const m = /^lms([0-9a-f]{32})$/.exec(e.id);
  if (!m) return null;
  const h = m[1];
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function eventSummary(s: SessionForEvent): string {
  if (s.title) return `English · ${s.title}`;
  if (s.session_type === "assessment") return `English assessment · ${s.student_name ?? ""}`.trim();
  const who = s.group_code ? `${s.group_code} ${s.group_name ?? ""}`.trim() : (s.student_name ?? "");
  const cat = s.category_name_en ? ` (${s.category_name_en})` : "";
  const makeup = s.session_type === "makeup" ? " · make-up" : "";
  return `English · ${who}${cat}${makeup}`;
}

export function buildEvent(s: SessionForEvent, appUrl: string) {
  const link = `${appUrl}/sessions/${s.id}`;
  return {
    id: eventIdFor(s.id),
    status: "confirmed",
    summary: eventSummary(s),
    location: s.location ?? s.meeting_url ?? undefined,
    description: [s.meeting_url ? `Online: ${s.meeting_url}` : null, `Open in the app: ${link}`].filter(Boolean).join("\n"),
    start: { dateTime: new Date(s.starts_at).toISOString(), timeZone: s.time_zone },
    end: { dateTime: new Date(s.ends_at).toISOString(), timeZone: s.time_zone },
    source: { title: "English LMS", url: link },
    extendedProperties: { private: { lmsSessionId: s.id } },
    reminders: { useDefault: true },
    guestsCanInviteOthers: false,
    guestsCanSeeOtherGuests: false,
  };
}

export type EventBody = ReturnType<typeof buildEvent>;

/** Fingerprint of what the app sends, so an unchanged session is not sent again. */
export function payloadHash(body: EventBody): string {
  const { summary, location, description, start, end, status } = body;
  return createHash("sha256").update(JSON.stringify({ summary, location, description, start, end, status })).digest("hex");
}

/** Minutes to wait before retry number `attempts` (1-based): 1, 5, 15, 60, then hourly for a day. */
export const MAX_ATTEMPTS = 28;
export function retryDelayMinutes(attempts: number): number | null {
  if (attempts >= MAX_ATTEMPTS) return null;
  return [1, 5, 15, 60][attempts - 1] ?? 60;
}

function sameInstant(a: string | undefined, b: string): boolean {
  return Boolean(a) && new Date(a!).getTime() === new Date(b).getTime();
}

export type IncomingDecision =
  | { kind: "ignore" }
  | { kind: "cancel_session" }
  | { kind: "accept_time"; starts_at: string; ends_at: string }
  | { kind: "repush" }
  | { kind: "conflict"; conflict: "deleted_completed_session" | "locked_session_changed" | "both_changed"; repush: boolean };

/** What to do with a changed Google event that belongs to a session. */
export function decideIncoming(args: {
  event: GoogleEvent;
  storedEtag: string | null;
  session: { status: string; starts_at: string; ends_at: string };
  locked: boolean;
  appChangePending: boolean;
}): IncomingDecision {
  const { event, storedEtag, session, locked, appChangePending } = args;
  if (storedEtag && event.etag === storedEtag) return { kind: "ignore" };

  if (event.status === "cancelled") {
    if (session.status === "cancelled") return { kind: "ignore" };
    if (locked) return { kind: "conflict", conflict: "deleted_completed_session", repush: true };
    if (appChangePending) return { kind: "conflict", conflict: "both_changed", repush: true };
    return { kind: "cancel_session" };
  }

  if (session.status === "cancelled") return { kind: "repush" };
  const start = event.start?.dateTime;
  const end = event.end?.dateTime;
  const moved = Boolean(start && end) && !(sameInstant(start, session.starts_at) && sameInstant(end, session.ends_at));
  if (!moved) return { kind: "repush" };
  if (locked || session.status !== "scheduled") return { kind: "conflict", conflict: "locked_session_changed", repush: true };
  if (appChangePending) return { kind: "conflict", conflict: "both_changed", repush: true };
  if (new Date(end!).getTime() <= new Date(start!).getTime()) return { kind: "repush" };
  return { kind: "accept_time", starts_at: new Date(start!).toISOString(), ends_at: new Date(end!).toISOString() };
}
