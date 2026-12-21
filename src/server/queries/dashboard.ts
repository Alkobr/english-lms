import "server-only";
import { createClient } from "@/lib/supabase/server";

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

  return {
    counts: {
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
