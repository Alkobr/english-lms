import "server-only";
import { createClient } from "@/lib/supabase/server";
import { businessToday } from "@/lib/dates";
import { PAGE_SIZE, safeSearch } from "./common";

const SUB_STATUSES = ["active", "paused", "cancelled", "expired"] as const;
const MONTH_STATUSES = ["paid", "partial", "pending", "overdue", "waived"] as const;

export type SubscriptionFilters = { q?: string; status?: string; owing?: string; page: number };

/** Current price terms (newest term per enrollment is what matters; ended terms stay for history). */
export async function listSubscriptions(f: SubscriptionFilters) {
  const supabase = await createClient();
  let query = supabase.from("subscription_list").select("*", { count: "exact" }).is("effective_to", null);
  const q = safeSearch(f.q);
  if (q) query = query.ilike("student_name", `%${q}%`);
  if (f.status && (SUB_STATUSES as readonly string[]).includes(f.status)) {
    query = query.eq("status", f.status as (typeof SUB_STATUSES)[number]);
  }
  if (f.owing === "overdue") query = query.gt("overdue_count", 0);
  const { data, count, error } = await query
    .order("overdue_count", { ascending: false })
    .order("student_name")
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getSubscription(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("subscription_list").select("*").eq("id", id).maybeSingle();
  return data;
}

/** Every price term of one enrollment, oldest first. */
export async function subscriptionTerms(enrollmentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("subscription_list")
    .select("*")
    .eq("enrollment_id", enrollmentId)
    .order("effective_from");
  return data ?? [];
}

/** Billing months (not voided) for an enrollment or a student, newest first. */
export async function billingMonths(by: { enrollmentId?: string; studentId?: string }) {
  const supabase = await createClient();
  let query = supabase.from("billing_month_list").select("*");
  if (by.enrollmentId) query = query.eq("enrollment_id", by.enrollmentId);
  if (by.studentId) query = query.eq("student_id", by.studentId);
  const { data, error } = await query.order("period_start", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Adjustments (discounts and extra charges) for a set of billing months. */
export async function adjustmentsFor(periodIds: string[]) {
  if (periodIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("billing_adjustments")
    .select("id, billing_period_id, amount_minor, reason, voided_at, void_reason, created_at")
    .in("billing_period_id", periodIds)
    .order("created_at");
  return data ?? [];
}

/** Payments for a set of billing months, or for a student, including voided ones (history is never hidden). */
export async function paymentsFor(by: { periodIds?: string[]; studentId?: string }) {
  const supabase = await createClient();
  let query = supabase.from("payment_list").select("*");
  if (by.periodIds) {
    if (by.periodIds.length === 0) return [];
    query = query.in("billing_period_id", by.periodIds);
  }
  if (by.studentId) query = query.eq("student_id", by.studentId);
  const { data } = await query.order("paid_on", { ascending: false }).order("created_at", { ascending: false });
  return data ?? [];
}

export async function paymentMethods() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payment_methods")
    .select("id, code, name_en, name_ar")
    .eq("is_active", true)
    .order("sort_order");
  return data ?? [];
}

export type PaymentFilters = { q?: string; month?: string; voided?: string; page: number };

/** Payments received in one calendar month (YYYY-MM), newest first. */
export async function listPayments(f: PaymentFilters) {
  const supabase = await createClient();
  const month = /^\d{4}-\d{2}$/.test(f.month ?? "") ? f.month! : businessToday().slice(0, 7);
  const start = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  let query = supabase.from("payment_list").select("*", { count: "exact" }).gte("paid_on", start).lt("paid_on", next);
  const q = safeSearch(f.q);
  if (q) query = query.ilike("student_name", `%${q}%`);
  if (f.voided !== "show") query = query.is("voided_at", null);
  const { data, count, error } = await query
    .order("paid_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (error) throw error;

  const { data: sums } = await supabase
    .from("payments")
    .select("amount_minor")
    .gte("paid_on", start)
    .lt("paid_on", next)
    .is("voided_at", null);
  const received = (sums ?? []).reduce((a, r) => a + Number(r.amount_minor), 0);
  return { rows: data ?? [], total: count ?? 0, month, received };
}

/** What is still owed across all students: open months, split into overdue and not yet due. */
export async function outstandingTotals() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("billing_period_balances")
    .select("status, remaining_minor")
    .in("status", ["pending", "partial", "overdue"]);
  let overdue = 0;
  let open = 0;
  let overdueCount = 0;
  for (const r of data ?? []) {
    const v = Number(r.remaining_minor ?? 0);
    open += v;
    if (r.status === "overdue") {
      overdue += v;
      overdueCount += 1;
    }
  }
  return { open, overdue, overdueCount };
}

/** Overdue months with who owes them, oldest due first (for the payments page). */
export async function overdueMonths(limit = 10) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("billing_month_list")
    .select("*")
    .eq("status", "overdue")
    .order("due_date")
    .limit(limit);
  return data ?? [];
}

/** Enrollments that have no current price yet, for "New subscription". */
export async function enrollmentsWithoutPrice() {
  const supabase = await createClient();
  const [{ data: enrollments }, { data: subs }] = await Promise.all([
    supabase
      .from("enrollment_list")
      .select("id, student_name, category_name_en, category_name_ar, starts_on, enrolled_on, status")
      .is("archived_at", null)
      .in("status", ["pending", "active", "paused"])
      .order("student_name"),
    supabase.from("subscriptions").select("enrollment_id").is("effective_to", null).neq("status", "cancelled"),
  ]);
  const priced = new Set((subs ?? []).map((s) => s.enrollment_id));
  return (enrollments ?? []).filter((e) => e.id && !priced.has(e.id));
}

export { MONTH_STATUSES, SUB_STATUSES };
