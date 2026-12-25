"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok } from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { runAction } from "@/server/actions/run";
import { calendarConfigured, disconnect, runSync } from "@/server/google/sync";

/** "Sync now": send waiting changes, then read Google's changes. */
export async function syncNow() {
  return runAction(z.object({}), {}, async () => {
    const r = await runSync({ pull: true });
    revalidatePath("/settings");
    revalidatePath("/sessions", "layout");
    if (!r.ok) return fail(r.error === "notConfigured" ? "calendarNotConfigured" : "calendarSyncFailed");
    return ok({ sent: r.sent, failed: r.failed, changes: r.changes });
  });
}

/** Light background round while the app is open (about every 5 minutes). Silent on errors. */
export async function backgroundSync() {
  return runAction(z.object({}), {}, async () => {
    if (!calendarConfigured()) return ok({ changed: false });
    const admin = createAdminClient();
    const { data: conn } = await admin
      .from("google_calendar_connections")
      .select("status, last_incremental_sync_at")
      .eq("status", "active")
      .limit(1)
      .maybeSingle();
    if (!conn) return ok({ changed: false });
    const last = conn.last_incremental_sync_at ? new Date(conn.last_incremental_sync_at).getTime() : 0;
    if (Date.now() - last < 4 * 60_000) return ok({ changed: false });
    const r = await runSync({ pull: true });
    return ok({ changed: r.changes > 0 });
  });
}

export async function disconnectCalendar() {
  return runAction(z.object({}), {}, async () => {
    await disconnect();
    revalidatePath("/settings");
    return ok();
  });
}

export async function retryFailed() {
  return runAction(z.object({}), {}, async () => {
    const admin = createAdminClient();
    await admin
      .from("calendar_sync_jobs")
      .update({ status: "failed", attempts: 0, next_attempt_at: new Date().toISOString() })
      .in("status", ["failed", "dead"]);
    await runSync({ pull: false });
    revalidatePath("/settings");
    return ok();
  });
}

const conflictInput = z.object({ id: z.uuid(), resolution: z.enum(["dismiss", "use_google_time"]) });

/**
 * Settles a conflict. "Dismiss" keeps the app's version (already sent to Google).
 * "Use Google's time" moves the session to the time Google had, if it is still scheduled.
 */
export async function resolveConflict(input: unknown) {
  return runAction(conflictInput, input, async ({ id, resolution }, staff) => {
    const admin = createAdminClient();
    const { data: c } = await admin.from("calendar_conflicts").select("*, calendar_event_mappings(session_id)").eq("id", id).maybeSingle();
    if (!c || c.resolved_at) return fail("notFound");
    if (resolution === "use_google_time") {
      const g = c.google_snapshot as { start?: { dateTime?: string }; end?: { dateTime?: string } } | null;
      const sessionId = (c.calendar_event_mappings as { session_id: string } | null)?.session_id;
      if (!g?.start?.dateTime || !g.end?.dateTime || !sessionId) return fail("constraint");
      const { data: s } = await admin.from("sessions").select("status, starts_at, recurring_schedule_id").eq("id", sessionId).maybeSingle();
      if (!s || s.status !== "scheduled") return fail("statusNotAllowed");
      const { error } = await admin
        .from("sessions")
        .update({
          previous_starts_at: s.starts_at,
          starts_at: new Date(g.start.dateTime).toISOString(),
          ends_at: new Date(g.end.dateTime).toISOString(),
          is_exception: s.recurring_schedule_id !== null,
        })
        .eq("id", sessionId);
      if (error) return fail("generic");
    }
    await admin
      .from("calendar_conflicts")
      .update({ resolution, resolved_at: new Date().toISOString(), resolved_by: staff.id })
      .eq("id", id);
    await runSync({ pull: false });
    revalidatePath("/settings");
    revalidatePath("/sessions", "layout");
    return ok();
  });
}
