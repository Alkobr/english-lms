import "server-only";
import { createClient } from "@/lib/supabase/server";
import { PLAN_STATUSES } from "@/lib/enums";
import { PAGE_SIZE, safeSearch } from "./common";

export async function listPlans(f: { q?: string; status?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("learning_plans")
    .select(
      "id, student_id, current_cefr_level, target_cefr_level, estimated_weeks, estimated_sessions, status, created_at, students!inner(full_name)",
      { count: "exact" },
    )
    .is("archived_at", null);
  const q = safeSearch(f.q);
  if (q) query = query.ilike("students.full_name", `%${q}%`);
  if (f.status && (PLAN_STATUSES as readonly string[]).includes(f.status)) {
    query = query.eq("status", f.status as (typeof PLAN_STATUSES)[number]);
  }
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;
  return {
    rows: (data ?? []).map(({ students, ...p }) => ({ ...p, student_name: students?.full_name ?? null })),
    total: count ?? 0,
  };
}

export async function getPlan(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("learning_plans")
    .select("*, students(id, full_name), assessments(id, assessed_on, cefr_level), course_categories(id, name_en, name_ar)")
    .eq("id", id)
    .maybeSingle();
  return data;
}

export async function planEnrollments(planId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollment_list")
    .select("*")
    .eq("learning_plan_id", planId)
    .is("archived_at", null)
    .order("enrolled_on", { ascending: false });
  return data ?? [];
}

export async function studentPlans(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("learning_plans")
    .select("id, status, current_cefr_level, target_cefr_level, created_at")
    .eq("student_id", studentId)
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}
