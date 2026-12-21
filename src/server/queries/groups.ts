import "server-only";
import { createClient } from "@/lib/supabase/server";
import { GROUP_STATUSES } from "@/lib/enums";
import { rankSuggestions } from "@/lib/group-suggestions";
import { PAGE_SIZE, safeSearch } from "./common";

export async function listGroups(f: { q?: string; status?: string; category?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase.from("group_list").select("*", { count: "exact" }).is("archived_at", null);
  const q = safeSearch(f.q);
  if (q) query = query.or(`name.ilike.%${q}%,code.ilike.%${q}%`);
  if (f.status && (GROUP_STATUSES as readonly string[]).includes(f.status)) {
    query = query.eq("status", f.status as (typeof GROUP_STATUSES)[number]);
  }
  if (f.category && /^[0-9a-f-]{36}$/i.test(f.category)) query = query.eq("category_id", f.category);
  const { data, count, error } = await query.order("code").range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getGroup(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("group_list").select("*").eq("id", id).maybeSingle();
  return data;
}

/** All membership periods of a group (current and past), with the student's name and level. */
export async function groupMembers(groupId: string) {
  const supabase = await createClient();
  const { data: memberships } = await supabase
    .from("group_memberships")
    .select("id, enrollment_id, joined_on, left_on, leave_reason")
    .eq("group_id", groupId)
    .order("joined_on", { ascending: false });
  const ids = [...new Set((memberships ?? []).map((m) => m.enrollment_id))];
  const { data: enrollments } = ids.length
    ? await supabase.from("enrollment_list").select("id, student_id, student_name, student_level, status").in("id", ids)
    : { data: [] };
  const byId = new Map((enrollments ?? []).map((e) => [e.id, e]));
  return (memberships ?? []).map((m) => ({ ...m, enrollment: byId.get(m.enrollment_id) ?? null }));
}

/** FR-CG-5 suggestions: group enrollments in the same category, pending or active, with no current group. */
export async function groupSuggestions(group: { category_id: string; cefr_level: Parameters<typeof rankSuggestions>[0] }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enrollment_list")
    .select("id, student_id, student_name, student_level, status")
    .eq("category_id", group.category_id)
    .eq("delivery_type", "group")
    .is("group_id", null)
    .in("status", ["pending", "active"])
    .is("archived_at", null)
    .is("student_archived_at", null);
  return rankSuggestions(
    group.cefr_level,
    (data ?? []).map((e) => ({
      enrollment_id: e.id!,
      student_id: e.student_id!,
      student_name: e.student_name ?? "",
      student_level: e.student_level,
      status: e.status ?? "pending",
    })),
  );
}
