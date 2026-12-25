import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import * as google from "./api";
import { GoogleError } from "./api";
import { missingGoogleSettings, siteUrl } from "./env";
import {
  buildEvent,
  decideIncoming,
  eventIdFor,
  payloadHash,
  retryDelayMinutes,
  sessionIdFromEvent,
  type GoogleEvent,
  type SessionForEvent,
} from "./events";

type Connection = Database["public"]["Tables"]["google_calendar_connections"]["Row"];
type Job = Database["public"]["Tables"]["calendar_sync_jobs"]["Row"];

export function calendarConfigured(): boolean {
  return missingGoogleSettings().length === 0;
}

export async function activeConnection(admin: AdminClient = createAdminClient()): Promise<Connection | null> {
  const { data } = await admin
    .from("google_calendar_connections")
    .select("*")
    .in("status", ["active", "needs_reauth"])
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return data;
}

const tokenCache = new Map<string, { token: string; expires: number }>();

async function accessToken(admin: AdminClient, conn: Connection): Promise<string> {
  const cached = tokenCache.get(conn.id);
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const { data: refresh } = await admin.rpc("calendar_read_refresh_token", { p_connection_id: conn.id });
  if (!refresh) throw new GoogleError(401, "invalid_grant");
  try {
    const t = await google.refreshAccessToken(refresh as string);
    tokenCache.set(conn.id, { token: t.access_token, expires: Date.now() + t.expires_in * 1000 });
    return t.access_token;
  } catch (e) {
    if (e instanceof GoogleError && e.needsReauth) {
      await admin.from("google_calendar_connections").update({ status: "needs_reauth" }).eq("id", conn.id);
    }
    throw e;
  }
}

async function log(
  admin: AdminClient,
  conn: Connection,
  direction: "push" | "pull" | "reconcile",
  outcome: string,
  extra: { session_id?: string | null; google_event_id?: string | null; detail?: Record<string, unknown> } = {},
) {
  await admin.from("calendar_sync_log").insert({
    connection_id: conn.id,
    direction,
    outcome,
    session_id: extra.session_id ?? null,
    google_event_id: extra.google_event_id ?? null,
    detail: (extra.detail ?? null) as never,
  });
}

// ---------------------------------------------------------------------------
// Connect
// ---------------------------------------------------------------------------

/** After Google sign-in: save the connection, keep the token in Vault, make the "Classes" calendar. */
export async function completeConnection(args: {
  staffId: string;
  email: string;
  refreshToken: string | undefined;
  accessToken: string;
  scopes: string[];
}) {
  const admin = createAdminClient();
  const existing = await activeConnection(admin);
  let conn: Connection;
  if (existing) {
    const { data, error } = await admin
      .from("google_calendar_connections")
      .update({ google_account_email: args.email, scopes: args.scopes, status: "active" })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error || !data) throw error ?? new Error("Connection not saved");
    conn = data;
  } else {
    const { data, error } = await admin
      .from("google_calendar_connections")
      .insert({ staff_id: args.staffId, google_account_email: args.email, scopes: args.scopes, status: "active" })
      .select("*")
      .single();
    if (error || !data) throw error ?? new Error("Connection not saved");
    conn = data;
  }
  if (args.refreshToken) {
    const { error } = await admin.rpc("calendar_store_refresh_token", { p_connection_id: conn.id, p_token: args.refreshToken });
    if (error) throw error;
  } else if (!conn.refresh_token_secret_id) {
    throw new GoogleError(400, "no_refresh_token");
  }
  tokenCache.set(conn.id, { token: args.accessToken, expires: Date.now() + 50 * 60_000 });

  // Reuse the calendar if it still exists; otherwise create "Classes" in the business time zone.
  let calendarId = conn.calendar_id;
  if (calendarId && !(await google.getCalendar(args.accessToken, calendarId))) calendarId = null;
  if (!calendarId) {
    const { data: settings } = await admin.from("app_settings").select("time_zone").maybeSingle();
    const cal = await google.createCalendar(args.accessToken, "Classes", settings?.time_zone ?? "Asia/Hebron");
    calendarId = cal!.id;
    // A new calendar has none of the old events.
    await admin.from("calendar_event_mappings").update({ sync_state: "unlinked", google_etag: null, last_pushed_hash: null }).eq("connection_id", conn.id);
    await admin.from("google_calendar_connections").update({ calendar_id: calendarId, sync_token: null }).eq("id", conn.id);
  }
  await admin.rpc("calendar_enqueue_all");
  await log(admin, conn, "reconcile", "connected", { detail: { email: args.email } });
}

export async function disconnect() {
  const admin = createAdminClient();
  const conn = await activeConnection(admin);
  if (!conn) return;
  try {
    const token = await accessToken(admin, conn);
    if (conn.channel_id && conn.channel_resource_id) await google.stopChannel(token, conn.channel_id, conn.channel_resource_id);
    const { data: refresh } = await admin.rpc("calendar_read_refresh_token", { p_connection_id: conn.id });
    if (refresh) await google.revokeToken(refresh as string);
  } catch {
    // Disconnect locally even if Google can't be reached.
  }
  tokenCache.delete(conn.id);
  await admin.from("calendar_sync_jobs").update({ status: "done", last_error: "disconnected" }).eq("connection_id", conn.id).in("status", ["queued", "failed"]);
  await admin.rpc("calendar_forget_refresh_token", { p_connection_id: conn.id });
  await log(admin, conn, "reconcile", "disconnected");
}

// ---------------------------------------------------------------------------
// App -> Google
// ---------------------------------------------------------------------------

async function sessionForEvent(admin: AdminClient, id: string): Promise<SessionForEvent | null> {
  const { data } = await admin.from("session_list").select("*").eq("id", id).maybeSingle();
  if (!data?.id) return null;
  return data as SessionForEvent;
}

async function pushOne(admin: AdminClient, conn: Connection, token: string, job: Job) {
  const calendarId = conn.calendar_id!;
  const { data: mapping } = await admin.from("calendar_event_mappings").select("*").eq("session_id", job.session_id).maybeSingle();
  const session = await sessionForEvent(admin, job.session_id);
  const eventId = mapping?.google_event_id ?? eventIdFor(job.session_id);

  if (!session || job.operation === "cancel" || session.status === "cancelled") {
    if (mapping && mapping.sync_state !== "unlinked") await google.deleteEvent(token, calendarId, eventId);
    if (mapping) {
      await admin
        .from("calendar_event_mappings")
        .update({ sync_state: "unlinked", google_etag: null, last_pushed_hash: null, last_error: null, last_pushed_at: new Date().toISOString() })
        .eq("id", mapping.id);
    }
    await log(admin, conn, "push", "deleted", { session_id: job.session_id, google_event_id: eventId });
    return;
  }

  const body = buildEvent(session, siteUrl());
  const hash = payloadHash(body);
  if (mapping && mapping.sync_state === "synced" && mapping.last_pushed_hash === hash) return;

  let result: GoogleEvent | null = null;
  if (!mapping || mapping.sync_state === "unlinked") {
    try {
      result = await google.insertEvent(token, calendarId, body);
    } catch (e) {
      // The id already exists (an earlier try, or a deleted event): update it instead.
      if (!(e instanceof GoogleError && e.status === 409)) throw e;
      result = await google.patchEvent(token, calendarId, eventId, body);
    }
  } else {
    try {
      result = await google.patchEvent(token, calendarId, eventId, body, mapping.google_etag);
    } catch (e) {
      if (!(e instanceof GoogleError && e.status === 412)) throw e;
      // Changed on both sides: the app wins; Google's version is kept for review.
      const current = await google.getEvent(token, calendarId, eventId);
      await admin.from("calendar_conflicts").insert({
        mapping_id: mapping.id,
        google_event_id: eventId,
        kind: "both_changed",
        app_snapshot: { starts_at: session.starts_at, ends_at: session.ends_at, summary: body.summary } as never,
        google_snapshot: current as never,
      });
      result = await google.patchEvent(token, calendarId, eventId, body);
    }
    if (!result) result = await google.insertEvent(token, calendarId, body); // deleted for good in Google
  }

  await admin.from("calendar_event_mappings").upsert(
    {
      session_id: job.session_id,
      connection_id: conn.id,
      google_event_id: result?.id ?? eventId,
      google_etag: result?.etag ?? null,
      last_pushed_hash: hash,
      last_pushed_at: new Date().toISOString(),
      sync_state: "synced",
      last_error: null,
    },
    { onConflict: "session_id" },
  );
  await log(admin, conn, "push", mapping && mapping.sync_state !== "unlinked" ? "updated" : "created", {
    session_id: job.session_id,
    google_event_id: eventId,
  });
}

/** Sends queued changes to Google. Safe to run from several places: jobs are claimed one time each. */
export async function pushChanges(limit = 25): Promise<{ sent: number; failed: number }> {
  const admin = createAdminClient();
  const conn = await activeConnection(admin);
  if (!conn || conn.status !== "active" || !conn.calendar_id) return { sent: 0, failed: 0 };
  await admin.rpc("calendar_release_stuck_jobs");
  const { data: jobs } = await admin.rpc("calendar_claim_jobs", { p_limit: limit });
  if (!jobs?.length) return { sent: 0, failed: 0 };
  let token: string;
  try {
    token = await accessToken(admin, conn);
  } catch {
    await admin.from("calendar_sync_jobs").update({ status: "queued", attempts: 0 }).in("id", jobs.map((j) => j.id));
    return { sent: 0, failed: jobs.length };
  }
  let sent = 0;
  let failed = 0;
  for (const job of jobs) {
    try {
      await pushOne(admin, conn, token, job);
      await admin.from("calendar_sync_jobs").update({ status: "done", last_error: null }).eq("id", job.id);
      sent++;
    } catch (e) {
      failed++;
      const reason = e instanceof GoogleError ? e.reason : "network";
      if (e instanceof GoogleError && e.needsReauth) {
        await admin.from("google_calendar_connections").update({ status: "needs_reauth" }).eq("id", conn.id);
      }
      const delay = retryDelayMinutes(job.attempts);
      await admin
        .from("calendar_sync_jobs")
        .update({
          status: delay === null ? "dead" : "failed",
          last_error: reason,
          next_attempt_at: new Date(Date.now() + (delay ?? 0) * 60_000).toISOString(),
        })
        .eq("id", job.id);
      await admin.from("calendar_event_mappings").update({ sync_state: "error", last_error: reason }).eq("session_id", job.session_id);
      await log(admin, conn, "push", "error", { session_id: job.session_id, detail: { reason } });
    }
  }
  return { sent, failed };
}

// ---------------------------------------------------------------------------
// Google -> App
// ---------------------------------------------------------------------------

async function applyIncoming(admin: AdminClient, conn: Connection, event: GoogleEvent) {
  const { data: mapping } = await admin
    .from("calendar_event_mappings")
    .select("*")
    .eq("connection_id", conn.id)
    .eq("google_event_id", event.id)
    .maybeSingle();

  if (!mapping) {
    // An event the app didn't make, added by hand to the Classes calendar.
    if (event.status === "cancelled" || sessionIdFromEvent(event)) return;
    const { data: open } = await admin
      .from("calendar_conflicts")
      .select("id")
      .eq("google_event_id", event.id)
      .is("resolved_at", null)
      .maybeSingle();
    if (!open) {
      await admin.from("calendar_conflicts").insert({ google_event_id: event.id, kind: "unlinked_event", google_snapshot: event as never });
    }
    return;
  }
  if (mapping.sync_state === "unlinked" && event.status === "cancelled") return;

  const { data: session } = await admin
    .from("sessions")
    .select("id, status, starts_at, ends_at, recurring_schedule_id")
    .eq("id", mapping.session_id)
    .maybeSingle();
  if (!session) return;
  const { count: marked } = await admin
    .from("session_participants")
    .select("id", { count: "exact", head: true })
    .eq("session_id", session.id)
    .neq("attendance", "pending");
  const { count: pending } = await admin
    .from("calendar_sync_jobs")
    .select("id", { count: "exact", head: true })
    .eq("session_id", session.id)
    .in("status", ["queued", "running", "failed"]);
  const locked = session.status === "completed" || session.status === "no_show" || (marked ?? 0) > 0;

  const decision = decideIncoming({
    event,
    storedEtag: mapping.google_etag,
    session,
    locked,
    appChangePending: (pending ?? 0) > 0,
  });
  const now = new Date().toISOString();

  switch (decision.kind) {
    case "ignore":
      return;
    case "cancel_session":
      // The outbox sees "cancelled" and finds the event already gone: nothing is sent back.
      await admin.from("calendar_event_mappings").update({ sync_state: "unlinked", google_etag: null, last_pushed_hash: null, last_pulled_updated_at: event.updated ?? now }).eq("id", mapping.id);
      await admin.from("sessions").update({ status: "cancelled", status_reason: "deleted_in_google" }).eq("id", session.id);
      await log(admin, conn, "pull", "cancelled_session", { session_id: session.id, google_event_id: event.id });
      return;
    case "accept_time":
      await admin.from("calendar_event_mappings").update({ google_etag: event.etag ?? null, last_pulled_updated_at: event.updated ?? now }).eq("id", mapping.id);
      await admin
        .from("sessions")
        .update({
          previous_starts_at: session.starts_at,
          starts_at: decision.starts_at,
          ends_at: decision.ends_at,
          is_exception: session.recurring_schedule_id !== null,
        })
        .eq("id", session.id);
      await log(admin, conn, "pull", "moved_session", { session_id: session.id, google_event_id: event.id });
      return;
    case "repush":
      await admin.from("calendar_event_mappings").update({ google_etag: event.etag ?? null, last_pushed_hash: null, last_pulled_updated_at: event.updated ?? now }).eq("id", mapping.id);
      await admin.rpc("calendar_enqueue", { p_session_id: session.id, p_operation: "upsert" });
      return;
    case "conflict":
      await admin.from("calendar_conflicts").insert({
        mapping_id: mapping.id,
        google_event_id: event.id,
        kind: decision.conflict,
        app_snapshot: { status: session.status, starts_at: session.starts_at, ends_at: session.ends_at } as never,
        google_snapshot: event as never,
      });
      await admin.from("calendar_event_mappings").update({ google_etag: event.etag ?? null, last_pushed_hash: null, sync_state: event.status === "cancelled" ? "unlinked" : "conflict", last_pulled_updated_at: event.updated ?? now }).eq("id", mapping.id);
      await log(admin, conn, "pull", `conflict_${decision.conflict}`, { session_id: session.id, google_event_id: event.id });
      return;
  }
}

/** Reads changes from Google with the sync token; a full re-read of the past week and ahead when needed. */
export async function pullChanges(): Promise<{ changes: number }> {
  const admin = createAdminClient();
  const conn = await activeConnection(admin);
  if (!conn || conn.status !== "active" || !conn.calendar_id) return { changes: 0 };
  const token = await accessToken(admin, conn);
  let syncToken = conn.sync_token;
  const full = !syncToken;
  let pageToken: string | undefined;
  let nextSyncToken: string | undefined;
  let changes = 0;
  for (let page = 0; page < 40; page++) {
    let res;
    try {
      res = await google.listEvents(token, conn.calendar_id, {
        syncToken,
        timeMin: full ? new Date(Date.now() - 7 * 86_400_000).toISOString() : undefined,
        pageToken,
      });
    } catch (e) {
      if (e instanceof GoogleError && e.status === 410 && syncToken) {
        // The sync token expired: start over with a full read.
        await admin.from("google_calendar_connections").update({ sync_token: null }).eq("id", conn.id);
        return pullChanges();
      }
      throw e;
    }
    for (const event of res.items ?? []) {
      await applyIncoming(admin, conn, event);
      changes++;
    }
    pageToken = res.nextPageToken;
    nextSyncToken = res.nextSyncToken ?? nextSyncToken;
    if (!pageToken) break;
    syncToken = conn.sync_token;
  }
  const stamp = new Date().toISOString();
  await admin
    .from("google_calendar_connections")
    .update({
      sync_token: nextSyncToken ?? conn.sync_token,
      last_incremental_sync_at: stamp,
      ...(full ? { last_full_sync_at: stamp } : {}),
    })
    .eq("id", conn.id);
  return { changes };
}

// ---------------------------------------------------------------------------
// Push notifications (only once the app has a public https address)
// ---------------------------------------------------------------------------

export function hashChannelToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function ensureWatch(admin: AdminClient, conn: Connection) {
  const base = siteUrl();
  if (!base.startsWith("https://") || !conn.calendar_id) return;
  const expiresSoon = !conn.channel_expires_at || new Date(conn.channel_expires_at).getTime() < Date.now() + 86_400_000;
  if (!expiresSoon) return;
  const token = await accessToken(admin, conn);
  if (conn.channel_id && conn.channel_resource_id) await google.stopChannel(token, conn.channel_id, conn.channel_resource_id);
  const channelToken = randomBytes(24).toString("hex");
  const channelId = randomUUID();
  const r = await google.watchEvents(token, conn.calendar_id, { id: channelId, address: `${base}/api/google/webhook`, token: channelToken });
  await admin
    .from("google_calendar_connections")
    .update({
      channel_id: channelId,
      channel_resource_id: r?.resourceId ?? null,
      channel_token_hash: hashChannelToken(channelToken),
      channel_expires_at: r?.expiration ? new Date(Number(r.expiration)).toISOString() : null,
    })
    .eq("id", conn.id);
}

/** A Google notification is trusted only if both the channel id and its secret token match. */
export async function verifyNotification(channelId: string | null, channelToken: string | null): Promise<boolean> {
  if (!channelId || !channelToken || !calendarConfigured()) return false;
  const admin = createAdminClient();
  const conn = await activeConnection(admin);
  return Boolean(conn && conn.channel_id === channelId && conn.channel_token_hash === hashChannelToken(channelToken));
}

// ---------------------------------------------------------------------------
// One sync round
// ---------------------------------------------------------------------------

let running: Promise<SyncResult> | null = null;
export type SyncResult = { ok: boolean; sent: number; failed: number; changes: number; error?: string };

/** Push, then pull, then push what the pull changed. One round at a time per server. */
export function runSync(opts: { pull?: boolean } = {}): Promise<SyncResult> {
  if (running) return running;
  running = (async () => {
    try {
      if (!calendarConfigured()) return { ok: false, sent: 0, failed: 0, changes: 0, error: "notConfigured" };
      const first = await pushChanges(100);
      let changes = 0;
      if (opts.pull !== false) {
        changes = (await pullChanges()).changes;
        const admin = createAdminClient();
        const conn = await activeConnection(admin);
        if (conn?.status === "active") await ensureWatch(admin, conn).catch(() => undefined);
      }
      const second = changes > 0 ? await pushChanges(100) : { sent: 0, failed: 0 };
      return { ok: true, sent: first.sent + second.sent, failed: first.failed + second.failed, changes };
    } catch (e) {
      return { ok: false, sent: 0, failed: 0, changes: 0, error: e instanceof GoogleError ? e.reason : "network" };
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Busy times in Mohammed's main Google calendar that overlap, if Google is connected. */
export async function googleBusy(startsAt: string, endsAt: string): Promise<{ start: string; end: string }[]> {
  if (!calendarConfigured()) return [];
  try {
    const admin = createAdminClient();
    const conn = await activeConnection(admin);
    if (!conn || conn.status !== "active") return [];
    const token = await accessToken(admin, conn);
    return await google.busyTimes(token, startsAt, endsAt);
  } catch {
    return [];
  }
}
