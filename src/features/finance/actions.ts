"use server";

import { revalidatePath } from "next/cache";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import type { PostgrestError } from "@supabase/supabase-js";
import {
  adjustmentSchema,
  changePriceSchema,
  paymentSchema,
  reasonSchema,
  subscriptionSchema,
  subscriptionStatusSchema,
} from "./schemas";

/** Business-rule refusals raised by the finance functions, mapped to "errors.finance.*" keys. */
const RULES: Record<string, string> = {
  overpay: "finance.overpay",
  has_payments: "finance.hasPayments",
  period_waived: "finance.periodWaived",
  period_unavailable: "finance.periodUnavailable",
  future_date: "finance.futureDate",
  "The change must start on a billing date": "finance.notBillingDate",
  "The change must start after the current price started": "finance.changeTooEarly",
  "This price term has already ended": "finance.termEnded",
  "A month after this date already has a payment": "finance.paidAfterChange",
  "Cancelled subscription": "finance.subscriptionCancelled",
};

function errorKey(error: PostgrestError | null): string {
  if (error?.code === "23514" && error.message && RULES[error.message]) return RULES[error.message];
  if (error?.code === "23P01") return "finance.overlap";
  return dbErrorKey(error);
}

function revalidateFinance(studentId?: string | null, subscriptionId?: string | null) {
  revalidatePath("/subscriptions");
  revalidatePath("/payments");
  revalidatePath("/dashboard");
  if (subscriptionId) revalidatePath(`/subscriptions/${subscriptionId}`);
  if (studentId) revalidatePath(`/students/${studentId}`);
  revalidatePath("/courses/enrollments", "layout");
}

async function studentOfPeriod(periodId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("billing_periods").select("student_id, subscription_id").eq("id", periodId).single();
  return data;
}

export async function createSubscription(input: unknown) {
  return runAction(subscriptionSchema, input, async (v) => {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("subscriptions")
      .insert({
        enrollment_id: v.enrollment_id,
        monthly_amount_minor: v.monthly_amount,
        billing_day: v.billing_day,
        effective_from: v.effective_from,
        expected_sessions_per_cycle: v.expected_sessions_per_cycle,
        pricing_notes: v.pricing_notes,
      })
      .select("id, enrollment:enrollments(student_id)")
      .single();
    if (error || !row) return fail(errorKey(error));
    const { error: genError } = await supabase.rpc("generate_billing_periods", { p_subscription_id: row.id });
    if (genError) return fail(errorKey(genError));
    revalidateFinance((row.enrollment as { student_id: string } | null)?.student_id, row.id);
    return ok({ id: row.id });
  });
}

export async function changePrice(input: unknown) {
  return runAction(changePriceSchema, input, async (v) => {
    const supabase = await createClient();
    const { data: newId, error } = await supabase.rpc("change_subscription_price", {
      p_subscription_id: v.subscription_id,
      p_from: v.from,
      p_amount_minor: v.monthly_amount,
      p_notes: v.notes ?? "",
    });
    if (error || !newId) return fail(errorKey(error));
    revalidateFinance(null, v.subscription_id);
    revalidatePath(`/subscriptions/${newId}`);
    return ok({ id: newId as string });
  });
}

export async function setSubscriptionStatus(input: unknown) {
  return runAction(subscriptionStatusSchema, input, async (v) => {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("subscriptions")
      .update({ status: v.status })
      .eq("id", v.subscription_id)
      .neq("status", "cancelled")
      .select("id, enrollment:enrollments(student_id)")
      .single();
    if (error || !row) return fail(errorKey(error));
    if (v.status === "active") await supabase.rpc("generate_billing_periods", { p_subscription_id: row.id });
    revalidateFinance((row.enrollment as { student_id: string } | null)?.student_id, row.id);
    return ok();
  });
}

export async function recordPayment(input: unknown) {
  return runAction(paymentSchema, input, async (v) => {
    const supabase = await createClient();
    if (!v.confirm_duplicate) {
      // Same month, same amount, same day: most likely entered twice. Ask before saving.
      const { count } = await supabase
        .from("payments")
        .select("id", { count: "exact", head: true })
        .eq("billing_period_id", v.billing_period_id)
        .eq("amount_minor", v.amount)
        .eq("paid_on", v.paid_on)
        .is("voided_at", null)
        .neq("idempotency_key", v.idempotency_key);
      if ((count ?? 0) > 0) return fail("finance.possibleDuplicate");
    }
    const { data: id, error } = await supabase.rpc("record_payment", {
      p_billing_period_id: v.billing_period_id,
      p_amount_minor: v.amount,
      p_paid_on: v.paid_on,
      p_payment_method_id: v.payment_method_id,
      p_reference: v.reference ?? "",
      p_notes: v.notes ?? "",
      p_idempotency_key: v.idempotency_key,
    });
    if (error || !id) {
      const key = errorKey(error);
      if (key === "finance.overpay") return fail(key, { amount: "overpay" });
      if (key === "finance.futureDate") return fail(key, { paid_on: "futureDate" });
      return fail(key);
    }
    const owner = await studentOfPeriod(v.billing_period_id);
    revalidateFinance(owner?.student_id, owner?.subscription_id);
    return ok({ id: id as string });
  });
}

export async function voidPayment(input: unknown) {
  return runAction(reasonSchema, input, async (v) => {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("payments")
      .update({ voided_at: new Date().toISOString(), void_reason: v.reason })
      .eq("id", v.id)
      .is("voided_at", null)
      .select("student_id, billing_period_id")
      .single();
    if (error || !row) return fail(errorKey(error));
    const owner = await studentOfPeriod(row.billing_period_id);
    revalidateFinance(row.student_id, owner?.subscription_id);
    return ok();
  });
}

export async function addAdjustment(input: unknown) {
  return runAction(adjustmentSchema, input, async (v) => {
    const supabase = await createClient();
    const { error } = await supabase.from("billing_adjustments").insert({
      billing_period_id: v.billing_period_id,
      amount_minor: v.kind === "discount" ? -Math.abs(v.amount) : Math.abs(v.amount),
      reason: v.reason,
    });
    if (error) return fail(errorKey(error));
    const owner = await studentOfPeriod(v.billing_period_id);
    revalidateFinance(owner?.student_id, owner?.subscription_id);
    return ok();
  });
}

export async function voidAdjustment(input: unknown) {
  return runAction(reasonSchema, input, async (v) => {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("billing_adjustments")
      .update({ voided_at: new Date().toISOString(), void_reason: v.reason })
      .eq("id", v.id)
      .is("voided_at", null)
      .select("billing_period_id")
      .single();
    if (error || !row) return fail(errorKey(error));
    const owner = await studentOfPeriod(row.billing_period_id);
    revalidateFinance(owner?.student_id, owner?.subscription_id);
    return ok();
  });
}

export async function waiveMonth(input: unknown) {
  return runAction(reasonSchema, input, async (v) => {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("billing_periods")
      .update({ waived: true, waive_reason: v.reason })
      .eq("id", v.id)
      .is("voided_at", null)
      .select("student_id, subscription_id")
      .single();
    if (error || !row) return fail(errorKey(error));
    revalidateFinance(row.student_id, row.subscription_id);
    return ok();
  });
}

export async function voidMonth(input: unknown) {
  return runAction(reasonSchema, input, async (v) => {
    const supabase = await createClient();
    const owner = await studentOfPeriod(v.id);
    const { error } = await supabase.rpc("void_billing_period", { p_billing_period_id: v.id, p_reason: v.reason });
    if (error) return fail(errorKey(error));
    revalidateFinance(owner?.student_id, owner?.subscription_id);
    return ok();
  });
}
