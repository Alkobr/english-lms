import "server-only";
import { createClient } from "@/lib/supabase/server";
import { businessToday } from "@/lib/dates";
import { localParts, queryWindow } from "@/lib/schedule";
import type { Database } from "@/types/database";

export type SessionRow = Database["public"]["Views"]["session_list"]["Row"];
export type ScheduleRow = Database["public"]["Tables"]["recurring_schedules"]["Row"];

export type SessionFilters = {
  studentId?: string;
  groupId?: string;
  enrollmentIds?: string[];
  status?: string;
};

/** Sessions whose local (Asia/Hebron) date is in [from, to), oldest first. */
export async function sessionsInRange(from: string, to: string, f: SessionFilters = {}): Promise<SessionRow[]> {
  const supabase = await createClient();
  const w = queryWindow(from, to);
  let query = supabase.from("session_list").select("*").gte("starts_at", w.gte).lt("starts_at", w.lt);
  if (f.groupId) query = query.eq("group_id", f.groupId);
  if (f.studentId) query = query.contains("participant_student_ids", [f.studentId]);
  if (f.status === "scheduled" || f.status === "completed" || f.status === "cancelled" || f.status === "no_show") {
    query = query.eq("status", f.status);
  }
  const { data, error } = await query.order("starts_at").limit(1000);
  if (error) throw error;
  return (data ?? []).filter((s) => {
    const d = localParts(s.starts_at!).date;
    return d >= from && d < to;
  });
}

/** Recent and upcoming sessions of a student or group, for their profile tab. */
export async function sessionsAround(f: { studentId?: string; groupId?: string }) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const base = () => {
    const q = supabase.from("session_list").select("*");
    return f.groupId ? q.eq("group_id", f.groupId) : q.contains("participant_student_ids", [f.studentId!]);
  };
  const [upcoming, past] = await Promise.all([
    base().gte("starts_at", now).order("starts_at").limit(12),
    base().lt("starts_at", now).order("starts_at", { ascending: false }).limit(20),
  ]);
  if (upcoming.error) throw upcoming.error;
  if (past.error) throw past.error;
  return { upcoming: upcoming.data ?? [], past: past.data ?? [] };
}

export async function getSession(id: string) {
  const supabase = await createClient();
  const { data: session } = await supabase.from("session_list").select("*").eq("id", id).maybeSingle();
  if (!session) return null;
  const { data: participants } = await supabase
    .from("session_participants")
    .select("id, enrollment_id, attendance, attendance_note")
    .eq("session_id", id);
  const enrollmentIds = (participants ?? []).map((p) => p.enrollment_id).filter((x): x is string => Boolean(x));
  const { data: enrollments } = enrollmentIds.length
    ? await supabase.from("enrollment_list").select("id, student_id, student_name, student_level").in("id", enrollmentIds)
    : { data: [] };
  const byId = new Map((enrollments ?? []).map((e) => [e.id, e]));
  const rows = (participants ?? [])
    .map((p) => {
      const e = p.enrollment_id ? byId.get(p.enrollment_id) : null;
      return {
        ...p,
        student_id: e?.student_id ?? session.student_id,
        student_name: e?.student_name ?? session.student_name,
        student_level: e?.student_level ?? null,
      };
    })
    .sort((a, b) => (a.student_name ?? "").localeCompare(b.student_name ?? ""));
  return { session, participants: rows };
}

/** Weekly slots of an enrollment or group: current and upcoming first, then ended ones. */
export async function schedulesFor(owner: { enrollmentId?: string; groupId?: string }): Promise<{
  current: ScheduleRow[];
  ended: ScheduleRow[];
}> {
  const supabase = await createClient();
  let query = supabase.from("recurring_schedules").select("*");
  query = owner.groupId ? query.eq("group_id", owner.groupId) : query.eq("enrollment_id", owner.enrollmentId!);
  const { data, error } = await query.order("weekday").order("start_time");
  if (error) throw error;
  const today = businessToday();
  const rows = data ?? [];
  return {
    current: rows.filter((r) => !r.effective_until || r.effective_until >= today),
    ended: rows.filter((r) => r.effective_until && r.effective_until < today),
  };
}

/** Other scheduled sessions that overlap the given time. */
export async function conflictsFor(startsAt: string, endsAt: string, excludeId?: string): Promise<SessionRow[]> {
  const supabase = await createClient();
  const { data: ids } = await supabase.rpc("session_conflicts", {
    p_starts: startsAt,
    p_ends: endsAt,
    p_exclude_id: excludeId,
  });
  const list = (ids ?? []) as unknown as string[];
  if (list.length === 0) return [];
  const { data } = await supabase.from("session_list").select("*").in("id", list).order("starts_at");
  return data ?? [];
}

/** Choices for the one-off session form: active enrollments (individual) and active groups; students for assessments. */
export async function sessionFormOptions() {
  const supabase = await createClient();
  const [enrollments, groups, students] = await Promise.all([
    supabase
      .from("enrollment_list")
      .select("id, student_name, category_name_en, category_name_ar, delivery_type, status")
      .eq("delivery_type", "individual")
      .in("status", ["active", "pending"])
      .is("archived_at", null)
      .is("student_archived_at", null)
      .order("student_name")
      .limit(500),
    supabase.from("group_list").select("id, code, name").in("status", ["active", "forming"]).is("archived_at", null).order("code").limit(200),
    supabase.from("students").select("id, full_name").is("archived_at", null).order("full_name").limit(1000),
  ]);
  return {
    enrollments: enrollments.data ?? [],
    groups: groups.data ?? [],
    students: students.data ?? [],
  };
}

export async function defaultSessionMinutes(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("default_session_minutes").maybeSingle();
  return data?.default_session_minutes ?? 60;
}
