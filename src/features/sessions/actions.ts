"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { googleBusy, runSync } from "@/server/google/sync";
import { addDays, localParts, type BusySpan } from "@/lib/schedule";
import { conflictsFor, sessionsInRange } from "@/server/queries/sessions";
import { sessionWho } from "./session-meta";
import { z } from "zod";
import {
  attendanceSchema,
  changeScheduleSchema,
  endScheduleSchema,
  parseTarget,
  rescheduleSchema,
  scheduleSchema,
  sessionDetailsSchema,
  sessionFormSchema,
  statusSchema,
} from "./schemas";

export type ConflictSummary = { id: string; starts_at: string; ends_at: string; label: string; busy: boolean };

function revalidateSessions(extra: string[] = []) {
  // Send the change to Google after the reply, so saving never waits for Google.
  after(async () => {
    await runSync({ pull: false });
  });
  revalidatePath("/sessions", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/students", "layout");
  revalidatePath("/courses", "layout");
  for (const p of extra) revalidatePath(p);
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function instant(supabase: Supabase, date: string, time: string, tz?: string) {
  const { data, error } = await supabase.rpc("local_to_instant", {
    p_date: date,
    p_time: time,
    p_tz: tz ?? "Asia/Hebron",
  });
  if (error || !data) throw error ?? new Error("No instant");
  return data as string;
}

async function conflictSummaries(start: string, end: string, excludeId?: string, busyLabel = "Google Calendar"): Promise<ConflictSummary[]> {
  const [rows, busy] = await Promise.all([conflictsFor(start, end, excludeId), googleBusy(start, end)]);
  const fromGoogle = busy.map((b, i) => ({ id: `busy-${i}`, starts_at: b.start, ends_at: b.end, label: busyLabel, busy: true }));
  return [...rows.map((r) => ({
    id: r.id!,
    starts_at: r.starts_at!,
    ends_at: r.ends_at!,
    label: r.group_code ? `${r.group_code} · ${r.group_name ?? ""}` : (r.student_name ?? ""),
    busy: false,
  })), ...fromGoogle];
}

// ---------------------------------------------------------------------------
// Weekly slots
// ---------------------------------------------------------------------------

/** Adds a weekly slot and creates its sessions for the coming weeks. */
export async function addSchedule(input: unknown) {
  return runAction(scheduleSchema, input, async (data) => {
    const supabase = await createClient();
    if (data.enrollment_id) {
      const { data: e } = await supabase.from("enrollments").select("delivery_type").eq("id", data.enrollment_id).maybeSingle();
      if (!e) return fail("notFound");
      if (e.delivery_type !== "individual") return fail("groupScheduleOnGroup");
    }
    const { data: tz } = await supabase.from("app_settings").select("time_zone").maybeSingle();
    const { data: created, error } = await supabase
      .from("recurring_schedules")
      .insert({
        enrollment_id: data.enrollment_id ?? null,
        group_id: data.group_id ?? null,
        weekday: data.weekday,
        start_time: data.start_time,
        duration_minutes: data.duration_minutes,
        effective_from: data.effective_from,
        effective_until: data.effective_until ?? null,
        location: data.location ?? null,
        meeting_url: data.meeting_url ?? null,
        time_zone: tz?.time_zone ?? "Asia/Hebron",
      })
      .select("id")
      .single();
    if (error || !created) return fail(dbErrorKey(error));
    const { data: count, error: genError } = await supabase.rpc("generate_sessions", { p_schedule_id: created.id });
    if (genError) return fail(dbErrorKey(genError));
    revalidateSessions();
    return ok({ created: count ?? 0 });
  });
}

/** Changes a slot from a date on ("this and following"). Untouched future sessions move to the new time. */
export async function changeSchedule(input: unknown) {
  return runAction(changeScheduleSchema, input, async (d) => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("change_schedule_from", {
      p_schedule_id: d.schedule_id,
      p_from: d.from,
      p_weekday: d.weekday,
      p_start_time: d.start_time,
      p_duration_minutes: d.duration_minutes,
      p_location: (d.location ?? null) as string,
      p_meeting_url: (d.meeting_url ?? null) as string,
    });
    if (error) return fail(dbErrorKey(error));
    revalidateSessions();
    return ok();
  });
}

/** Ends a slot after its last date. Later sessions that were not changed by hand are cancelled. */
export async function endSchedule(input: unknown) {
  return runAction(endScheduleSchema, input, async (d) => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("end_schedule", { p_schedule_id: d.schedule_id, p_last_date: d.last_date });
    if (error) return fail(dbErrorKey(error));
    revalidateSessions();
    return ok();
  });
}

// ---------------------------------------------------------------------------
// Single sessions
// ---------------------------------------------------------------------------

/**
 * Creates a one-off session. If it overlaps another scheduled session, nothing is saved and the
 * overlaps are returned, so Mohammed can look and choose "Save anyway" (force).
 */
export async function createSession(input: unknown) {
  return runAction(sessionFormSchema, input, async (d) => {
    const supabase = await createClient();
    const start = await instant(supabase, d.date, d.start_time);
    const end = new Date(new Date(start).getTime() + d.duration_minutes * 60_000).toISOString();
    if (!d.force) {
      const conflicts = await conflictSummaries(start, end);
      if (conflicts.length > 0) return ok({ id: null as string | null, conflicts });
    }
    const target = parseTarget(d.target);
    const { data: id, error } = await supabase.rpc("create_session", {
      p_session_type: d.session_type,
      p_enrollment_id: d.session_type === "assessment" ? null : target.enrollment_id,
      p_group_id: d.session_type === "assessment" ? null : target.group_id,
      p_student_id: d.session_type === "assessment" ? d.student_id! : null,
      p_date: d.date,
      p_start_time: d.start_time,
      p_duration_minutes: d.duration_minutes,
      p_location: d.location ?? null,
      p_meeting_url: d.meeting_url ?? null,
      p_title: d.title ?? null,
      p_notes: d.notes ?? null,
    } as never);
    if (error || !id) return fail(dbErrorKey(error));
    revalidateSessions();
    return ok({ id: id as unknown as string, conflicts: [] as ConflictSummary[] });
  });
}

/** Moves one session ("this session only"). Same overlap check as creating one. */
export async function rescheduleSession(input: unknown) {
  return runAction(rescheduleSchema, input, async (d) => {
    const supabase = await createClient();
    const { data: s } = await supabase.from("sessions").select("time_zone").eq("id", d.session_id).maybeSingle();
    if (!s) return fail("notFound");
    const start = await instant(supabase, d.date, d.start_time, s.time_zone);
    const end = new Date(new Date(start).getTime() + d.duration_minutes * 60_000).toISOString();
    if (!d.force) {
      const conflicts = await conflictSummaries(start, end, d.session_id);
      if (conflicts.length > 0) return ok({ moved: false, conflicts });
    }
    const { error } = await supabase.rpc("reschedule_session", {
      p_session_id: d.session_id,
      p_date: d.date,
      p_start_time: d.start_time,
      p_duration_minutes: d.duration_minutes,
    });
    if (error) return fail(error.code === "23514" ? "sessionNotMovable" : dbErrorKey(error));
    revalidateSessions([`/sessions/${d.session_id}`]);
    return ok({ moved: true, conflicts: [] as ConflictSummary[] });
  });
}

export async function setSessionStatus(input: unknown) {
  return runAction(statusSchema, input, async (d) => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_session_status", {
      p_session_id: d.session_id,
      p_status: d.status,
      p_reason: d.reason ?? "",
    });
    if (error) return fail(error.code === "23514" ? "statusNotAllowed" : dbErrorKey(error));
    revalidateSessions([`/sessions/${d.session_id}`]);
    return ok();
  });
}

/** Saves attendance for the participants of one session. Each row must belong to that session. */
export async function saveAttendance(input: unknown) {
  return runAction(attendanceSchema, input, async (d) => {
    const supabase = await createClient();
    const { data: s } = await supabase.from("sessions").select("status").eq("id", d.session_id).maybeSingle();
    if (!s) return fail("notFound");
    if (s.status === "cancelled") return fail("attendanceCancelled");
    for (const row of d.rows) {
      const { error } = await supabase
        .from("session_participants")
        .update({ attendance: row.attendance, attendance_note: row.attendance_note ?? null })
        .eq("id", row.id)
        .eq("session_id", d.session_id);
      if (error) return fail(dbErrorKey(error));
    }
    revalidateSessions([`/sessions/${d.session_id}`]);
    return ok();
  });
}

export async function saveSessionDetails(input: unknown) {
  return runAction(sessionDetailsSchema, input, async (d) => {
    const supabase = await createClient();
    const { error } = await supabase
      .from("sessions")
      .update({
        title: d.title ?? null,
        location: d.location ?? null,
        meeting_url: d.meeting_url ?? null,
        notes: d.notes ?? null,
      })
      .eq("id", d.session_id);
    if (error) return fail(dbErrorKey(error));
    revalidateSessions([`/sessions/${d.session_id}`]);
    return ok();
  });
}

const busySchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), exclude: z.uuid().nullable().optional() });

/**
 * Sessions already booked on a day (not cancelled), as minutes from local midnight, so the time
 * picker can grey out taken times. Mohammed teaches alone, so any session makes the time taken.
 */
export async function busyOnDate(input: unknown) {
  return runAction(busySchema, input, async ({ date, exclude }) => {
    const rows = await sessionsInRange(addDays(date, -1), addDays(date, 1));
    const spans: BusySpan[] = [];
    for (const s of rows) {
      if (!s.starts_at || !s.ends_at || s.status === "cancelled" || s.id === exclude) continue;
      const a = localParts(s.starts_at);
      const b = localParts(s.ends_at);
      if (a.date > date || b.date < date) continue;
      const start = a.date < date ? 0 : a.minutes;
      const end = b.date > date ? 24 * 60 : b.minutes;
      if (end > start) spans.push({ start, end, label: sessionWho(s) });
    }
    spans.sort((x, y) => x.start - y.start);
    return ok({ spans });
  });
}
