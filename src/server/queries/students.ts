import "server-only";
import { createClient } from "@/lib/supabase/server";
import { CEFR_LEVELS, STUDENT_STATUSES } from "@/lib/enums";
import { PAGE_SIZE, safeSearch } from "./common";

export type StudentListFilters = {
  q?: string;
  status?: string;
  level?: string;
  type?: string;
  sort?: string;
  dir?: string;
  page: number;
};

const SORTS = { name: "full_name", registered: "registration_date", level: "current_level" } as const;

export async function listStudents(f: StudentListFilters) {
  const supabase = await createClient();
  let query = supabase.from("student_list").select("*", { count: "exact" });

  const q = safeSearch(f.q);
  if (q) query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q}%,primary_contact_phone.ilike.%${q}%,email.ilike.%${q}%`);

  if (f.status === "archived") query = query.not("archived_at", "is", null);
  else {
    query = query.is("archived_at", null);
    if (f.status && (STUDENT_STATUSES as readonly string[]).includes(f.status)) {
      query = query.eq("status", f.status as (typeof STUDENT_STATUSES)[number]);
    }
  }
  if (f.level && (CEFR_LEVELS as readonly string[]).includes(f.level)) {
    query = query.eq("current_level", f.level as (typeof CEFR_LEVELS)[number]);
  }
  if (f.type === "individual") query = query.eq("has_individual", true);
  if (f.type === "group") query = query.eq("has_group", true);

  const sortKey = (f.sort && f.sort in SORTS ? f.sort : "name") as keyof typeof SORTS;
  const ascending = f.dir ? f.dir !== "desc" : sortKey === "name";
  query = query
    .order(SORTS[sortKey], { ascending, nullsFirst: false })
    .order("full_name", { ascending: true })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0, sort: sortKey, dir: (ascending ? "asc" : "desc") as "asc" | "desc" };
}

export async function getStudent(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("students").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function getStudentProfile(id: string) {
  const supabase = await createClient();
  const [student, level, contacts, assessments, plans, enrollments, categories] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    supabase.from("student_current_levels").select("*").eq("student_id", id).maybeSingle(),
    supabase
      .from("student_contacts")
      .select("id, relationship, is_primary, contacts(id, full_name, phone, email, social_handle, student_contacts(student_id, students(id, full_name)))")
      .eq("student_id", id)
      .order("is_primary", { ascending: false })
      .order("created_at"),
    supabase
      .from("assessments")
      .select("*")
      .eq("student_id", id)
      .is("archived_at", null)
      .order("assessed_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("learning_plans")
      .select("*")
      .eq("student_id", id)
      .is("archived_at", null)
      .order("created_at", { ascending: false }),
    supabase.from("enrollment_list").select("*").eq("student_id", id).is("archived_at", null).order("enrolled_on", { ascending: false }),
    supabase.from("course_categories").select("id, name_en, name_ar"),
  ]);
  if (!student.data) return null;
  return {
    student: student.data,
    level: level.data,
    contacts: contacts.data ?? [],
    assessments: assessments.data ?? [],
    plans: plans.data ?? [],
    enrollments: enrollments.data ?? [],
    categories: categories.data ?? [],
  };
}

export async function activeCategories() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("course_categories")
    .select("id, code, name_en, name_ar, is_active")
    .order("sort_order");
  return data ?? [];
}
