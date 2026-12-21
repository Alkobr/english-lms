import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DELIVERY_TYPES, ENROLLMENT_STATUSES } from "@/lib/enums";
import { PAGE_SIZE, safeSearch } from "./common";

export type EnrollmentFilters = { q?: string; status?: string; type?: string; category?: string; page: number };

export async function listEnrollments(f: EnrollmentFilters) {
  const supabase = await createClient();
  let query = supabase
    .from("enrollment_list")
    .select("*", { count: "exact" })
    .is("archived_at", null)
    .is("student_archived_at", null);
  const q = safeSearch(f.q);
  if (q) query = query.ilike("student_name", `%${q}%`);
  if (f.status && (ENROLLMENT_STATUSES as readonly string[]).includes(f.status)) {
    query = query.eq("status", f.status as (typeof ENROLLMENT_STATUSES)[number]);
  }
  if (f.type && (DELIVERY_TYPES as readonly string[]).includes(f.type)) {
    query = query.eq("delivery_type", f.type as (typeof DELIVERY_TYPES)[number]);
  }
  if (f.category && /^[0-9a-f-]{36}$/i.test(f.category)) query = query.eq("category_id", f.category);
  const { data, count, error } = await query
    .order("enrolled_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getEnrollment(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("enrollment_list").select("*").eq("id", id).maybeSingle();
  return data;
}

/** Groups that can take new members (not closed, not archived). */
export async function openGroups() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("groups")
    .select("id, code, name, category_id, cefr_level, status")
    .is("archived_at", null)
    .neq("status", "closed")
    .order("code");
  return data ?? [];
}
