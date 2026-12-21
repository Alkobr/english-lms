import "server-only";
import { createClient } from "@/lib/supabase/server";
import { CEFR_LEVELS } from "@/lib/enums";
import { PAGE_SIZE, safeSearch } from "./common";

export async function listAssessments(f: { q?: string; level?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("assessments")
    .select("id, student_id, assessed_on, kind, cefr_level, target_cefr_level, students!inner(full_name, archived_at)", { count: "exact" })
    .is("archived_at", null);
  const q = safeSearch(f.q);
  if (q) query = query.ilike("students.full_name", `%${q}%`);
  if (f.level && (CEFR_LEVELS as readonly string[]).includes(f.level)) {
    query = query.eq("cefr_level", f.level as (typeof CEFR_LEVELS)[number]);
  }
  const { data, count, error } = await query
    .order("assessed_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;
  return {
    rows: (data ?? []).map((a) => ({ ...a, student_name: a.students?.full_name ?? null })),
    total: count ?? 0,
  };
}

export async function getAssessment(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("assessments")
    .select("*, students(id, full_name)")
    .eq("id", id)
    .maybeSingle();
  return data;
}

export async function studentAssessments(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("assessments")
    .select("*")
    .eq("student_id", studentId)
    .is("archived_at", null)
    .order("assessed_on", { ascending: false })
    .order("created_at", { ascending: false });
  return data ?? [];
}
