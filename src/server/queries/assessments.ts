import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ASSESSMENT_KINDS, CEFR_LEVELS, type CefrLevel } from "@/lib/enums";
import { PAGE_SIZE, safeSearch } from "./common";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export async function listAssessments(f: { q?: string; level?: string; kind?: string; from?: string; to?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("assessments")
    .select("id, student_id, assessed_on, kind, cefr_level, target_cefr_level, weaknesses, improvement_areas, students!inner(full_name, archived_at)", {
      count: "exact",
    })
    .is("archived_at", null);
  const q = safeSearch(f.q);
  if (q) query = query.ilike("students.full_name", `%${q}%`);
  if (f.level && (CEFR_LEVELS as readonly string[]).includes(f.level)) {
    query = query.eq("cefr_level", f.level as (typeof CEFR_LEVELS)[number]);
  }
  if (f.kind && (ASSESSMENT_KINDS as readonly string[]).includes(f.kind)) {
    query = query.eq("kind", f.kind as (typeof ASSESSMENT_KINDS)[number]);
  }
  if (f.from && ISO.test(f.from)) query = query.gte("assessed_on", f.from);
  if (f.to && ISO.test(f.to)) query = query.lte("assessed_on", f.to);
  const { data, count, error } = await query
    .order("assessed_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;
  const rows = data ?? [];

  // The level each student had at their previous assessment, to show the change.
  const studentIds = [...new Set(rows.map((r) => r.student_id))];
  const history = new Map<string, { id: string; assessed_on: string; created_at: string; cefr_level: CefrLevel }[]>();
  if (studentIds.length) {
    const { data: all, error: hErr } = await supabase
      .from("assessments")
      .select("id, student_id, assessed_on, created_at, cefr_level")
      .in("student_id", studentIds)
      .is("archived_at", null)
      .order("assessed_on", { ascending: true })
      .order("created_at", { ascending: true });
    if (hErr) throw hErr;
    for (const a of all ?? []) {
      const list = history.get(a.student_id) ?? [];
      list.push(a);
      history.set(a.student_id, list);
    }
  }
  const previousLevel = (studentId: string, id: string): CefrLevel | null => {
    const list = history.get(studentId) ?? [];
    const i = list.findIndex((a) => a.id === id);
    return i > 0 ? list[i - 1].cefr_level : null;
  };

  return {
    rows: rows.map((a) => ({ ...a, student_name: a.students?.full_name ?? null, previous_level: previousLevel(a.student_id, a.id) })),
    total: count ?? 0,
  };
}

/** Figures for the top of the Assessments page. */
export async function assessmentOverview(monthStart: string) {
  const supabase = await createClient();
  const base = () => supabase.from("assessments").select("id", { count: "exact" }).is("archived_at", null).limit(0);
  const [total, thisMonth, followUps, waiting] = await Promise.all([
    base(),
    base().gte("assessed_on", monthStart),
    base().eq("kind", "follow_up"),
    supabase.from("student_list").select("id", { count: "exact" }).eq("status", "prospect").is("archived_at", null).limit(0),
  ]);
  for (const r of [total, thisMonth, followUps, waiting]) if (r.error) throw r.error;
  return { total: total.count ?? 0, thisMonth: thisMonth.count ?? 0, followUps: followUps.count ?? 0, waiting: waiting.count ?? 0 };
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
