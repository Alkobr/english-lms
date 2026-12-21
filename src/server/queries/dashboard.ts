import "server-only";
import { createClient } from "@/lib/supabase/server";
import { businessToday } from "@/lib/dates";
import { CEFR_LEVELS } from "@/lib/enums";

const PREVIEW = 5;

/**
 * Everything the dashboard shows, from real records only (never sample numbers).
 * Each "attention" list returns its total and the first few rows to act on.
 */
export async function dashboardData() {
  const supabase = await createClient();
  const students = () => supabase.from("student_list").select("id, full_name, current_level, registration_date", { count: "exact" }).is("archived_at", null);

  const [active, prospects, assessedNoEnrollment, waitingForGroup, pendingEnrollments, formingGroups, activeEnrollments, recent] =
    await Promise.all([
      students().eq("status", "active").limit(0),
      students().eq("status", "prospect").order("registration_date", { ascending: true }).limit(PREVIEW),
      students().eq("status", "assessed").eq("active_enrollments", 0).order("registration_date", { ascending: true }).limit(PREVIEW),
      supabase
        .from("enrollment_list")
        .select("id, student_id, student_name, student_level, category_name_en, category_name_ar", { count: "exact" })
        .eq("delivery_type", "group")
        .is("group_id", null)
        .in("status", ["pending", "active"])
        .is("archived_at", null)
        .is("student_archived_at", null)
        .order("enrolled_on", { ascending: true })
        .limit(PREVIEW),
      supabase
        .from("enrollment_list")
        .select("id, student_id, student_name, student_level, category_name_en, category_name_ar", { count: "exact" })
        .eq("status", "pending")
        .is("archived_at", null)
        .is("student_archived_at", null)
        .order("enrolled_on", { ascending: true })
        .limit(PREVIEW),
      supabase
        .from("group_list")
        .select("id, code, name, cefr_level, current_members", { count: "exact" })
        .eq("status", "forming")
        .is("archived_at", null)
        .order("code")
        .limit(PREVIEW),
      supabase.from("enrollment_list").select("id", { count: "exact" }).eq("status", "active").is("archived_at", null).limit(0),
      supabase
        .from("student_list")
        .select("id, full_name, current_level, status, registration_date")
        .is("archived_at", null)
        .order("created_at", { ascending: false })
        .limit(PREVIEW),
    ]);

  for (const r of [active, prospects, assessedNoEnrollment, waitingForGroup, pendingEnrollments, formingGroups, activeEnrollments, recent]) {
    if (r.error) throw r.error;
  }

  const extra = await overviewData(supabase);

  return {
    ...extra,
    counts: {
      ...extra.counts,
      activeStudents: active.count ?? 0,
      prospects: prospects.count ?? 0,
      activeEnrollments: activeEnrollments.count ?? 0,
      formingGroups: formingGroups.count ?? 0,
    },
    attention: {
      prospects: { total: prospects.count ?? 0, rows: prospects.data ?? [] },
      assessedNoEnrollment: { total: assessedNoEnrollment.count ?? 0, rows: assessedNoEnrollment.data ?? [] },
      waitingForGroup: { total: waitingForGroup.count ?? 0, rows: waitingForGroup.data ?? [] },
      pendingEnrollments: { total: pendingEnrollments.count ?? 0, rows: pendingEnrollments.data ?? [] },
      formingGroups: { total: formingGroups.count ?? 0, rows: formingGroups.data ?? [] },
    },
    recent: recent.data ?? [],
  };
}

type Client = Awaited<ReturnType<typeof createClient>>;
const DAY = 24 * 60 * 60 * 1000;

export type ActivityItem = {
  key: string;
  kind: "student" | "assessment" | "plan" | "payment";
  at: string;
  studentId: string;
  studentName: string;
  level?: string | null;
  amountMinor?: number;
  currency?: string;
};

/** Figures, schedule, money and activity for the dashboard overview. All from stored records. */
async function overviewData(supabase: Client) {
  const now = new Date();
  const today = businessToday(now);
  const monthStart = `${today.slice(0, 8)}01`;
  const weekAhead = new Date(now.getTime() + 7 * DAY).toISOString();

  const [total, newThisMonth, activeGroups, levels, upcoming, due, students, assessments, plans, payments] = await Promise.all([
    supabase.from("student_list").select("id", { count: "exact" }).is("archived_at", null).limit(0),
    supabase.from("student_list").select("id", { count: "exact" }).is("archived_at", null).gte("registration_date", monthStart).limit(0),
    supabase.from("group_list").select("id", { count: "exact" }).eq("status", "active").is("archived_at", null).limit(0),
    supabase.from("student_list").select("current_level").is("archived_at", null).limit(5000),
    supabase
      .from("sessions")
      .select("id, starts_at, ends_at, session_type, title, student_id, group_id, students(full_name), groups(code, name, cefr_level)", { count: "exact" })
      .eq("status", "scheduled")
      .gte("starts_at", now.toISOString())
      .lt("starts_at", weekAhead)
      .order("starts_at", { ascending: true })
      .limit(PREVIEW),
    supabase
      .from("billing_period_balances")
      .select("billing_period_id, student_id, due_date, remaining_minor, currency, status", { count: "exact" })
      .in("status", ["pending", "partial", "overdue"])
      .gt("remaining_minor", 0)
      .lte("due_date", today)
      .order("due_date", { ascending: true })
      .limit(PREVIEW),
    supabase.from("students").select("id, full_name, created_at").is("archived_at", null).order("created_at", { ascending: false }).limit(PREVIEW),
    supabase
      .from("assessments")
      .select("id, created_at, cefr_level, student_id, students!inner(full_name)")
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(PREVIEW),
    supabase
      .from("learning_plans")
      .select("id, created_at, target_cefr_level, student_id, students!inner(full_name)")
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(PREVIEW),
    supabase
      .from("payments")
      .select("id, created_at, amount_minor, currency, student_id, students!inner(full_name)")
      .is("voided_at", null)
      .order("created_at", { ascending: false })
      .limit(PREVIEW),
  ]);

  for (const r of [total, newThisMonth, activeGroups, levels, upcoming, due, students, assessments, plans, payments]) {
    if (r.error) throw r.error;
  }

  // Student names for the money rows (the balance view has ids only).
  const dueRows = due.data ?? [];
  const ids = [...new Set(dueRows.map((r) => r.student_id).filter((id): id is string => Boolean(id)))];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data, error } = await supabase.from("students").select("id, full_name").in("id", ids);
    if (error) throw error;
    for (const s of data ?? []) names.set(s.id, s.full_name);
  }

  const levelCounts: Record<string, number> = {};
  let unassessed = 0;
  for (const row of levels.data ?? []) {
    if (row.current_level && (CEFR_LEVELS as readonly string[]).includes(row.current_level)) {
      levelCounts[row.current_level] = (levelCounts[row.current_level] ?? 0) + 1;
    } else unassessed += 1;
  }

  const activity: ActivityItem[] = [
    ...(students.data ?? []).map((s) => ({ key: `s-${s.id}`, kind: "student" as const, at: s.created_at, studentId: s.id, studentName: s.full_name })),
    ...(assessments.data ?? []).map((a) => ({
      key: `a-${a.id}`,
      kind: "assessment" as const,
      at: a.created_at,
      studentId: a.student_id,
      studentName: a.students?.full_name ?? "",
      level: a.cefr_level,
    })),
    ...(plans.data ?? []).map((p) => ({
      key: `p-${p.id}`,
      kind: "plan" as const,
      at: p.created_at,
      studentId: p.student_id,
      studentName: p.students?.full_name ?? "",
      level: p.target_cefr_level,
    })),
    ...(payments.data ?? []).map((p) => ({
      key: `m-${p.id}`,
      kind: "payment" as const,
      at: p.created_at,
      studentId: p.student_id,
      studentName: p.students?.full_name ?? "",
      amountMinor: p.amount_minor,
      currency: p.currency,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return {
    counts: {
      totalStudents: total.count ?? 0,
      newThisMonth: newThisMonth.count ?? 0,
      activeGroups: activeGroups.count ?? 0,
      upcomingSessions: upcoming.count ?? 0,
      paymentsDue: due.count ?? 0,
    },
    upcoming: (upcoming.data ?? []).map((s) => ({
      id: s.id,
      startsAt: s.starts_at,
      endsAt: s.ends_at,
      type: s.session_type,
      title: s.title,
      studentId: s.student_id,
      studentName: s.students?.full_name ?? null,
      groupId: s.group_id,
      groupLabel: s.groups ? `${s.groups.code} · ${s.groups.name}` : null,
      groupLevel: s.groups?.cefr_level ?? null,
    })),
    paymentsDue: dueRows.map((r) => ({
      key: r.billing_period_id ?? `${r.student_id}-${r.due_date}`,
      studentId: r.student_id,
      studentName: (r.student_id && names.get(r.student_id)) || "",
      dueDate: r.due_date,
      remainingMinor: r.remaining_minor ?? 0,
      currency: r.currency ?? "ILS",
      overdue: r.status === "overdue",
    })),
    levels: { counts: levelCounts, unassessed },
    activity,
  };
}
