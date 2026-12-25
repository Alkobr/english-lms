import { z } from "zod";
import { businessToday } from "@/lib/dates";
import { parseAmountToMinor } from "@/lib/money";
import { optionalInt, optionalText, requiredDate, requiredText, uuid } from "@/lib/validation";

/** An amount typed in shekels ("650", "650.50") becomes integer agorot. Never a float. */
export const amountMinor = (allowNegative = false) =>
  z
    .union([z.string(), z.number()], { error: "required" })
    .transform((v, ctx) => {
      const raw = String(v).trim();
      if (raw === "") {
        ctx.addIssue({ code: "custom", message: "required" });
        return z.NEVER;
      }
      const negative = allowNegative && raw.startsWith("-");
      const minor = parseAmountToMinor(negative ? raw.slice(1) : raw);
      if (minor === null || minor === 0) {
        ctx.addIssue({ code: "custom", message: "invalidAmount" });
        return z.NEVER;
      }
      return negative ? -minor : minor;
    });

const notFuture = (d: string) => d <= businessToday();

export const subscriptionSchema = z.object({
  enrollment_id: uuid,
  monthly_amount: amountMinor(),
  billing_day: z.coerce.number({ error: "required" }).int({ error: "billingDay" }).min(1, { error: "billingDay" }).max(28, { error: "billingDay" }),
  effective_from: requiredDate,
  expected_sessions_per_cycle: optionalInt(0, 60),
  pricing_notes: optionalText(1000),
});

export const changePriceSchema = z.object({
  subscription_id: uuid,
  from: requiredDate,
  monthly_amount: amountMinor(),
  notes: optionalText(1000),
});

export const subscriptionStatusSchema = z.object({
  subscription_id: uuid,
  status: z.enum(["active", "paused", "cancelled"]),
});

export const paymentSchema = z.object({
  billing_period_id: uuid,
  amount: amountMinor(),
  paid_on: requiredDate.refine(notFuture, { error: "futureDate" }),
  payment_method_id: uuid,
  reference: optionalText(200),
  notes: optionalText(1000),
  idempotency_key: uuid,
  /** Set after the "looks like a duplicate" warning was seen. */
  confirm_duplicate: z.boolean().default(false),
});

export const adjustmentSchema = z.object({
  billing_period_id: uuid,
  kind: z.enum(["discount", "charge"]),
  amount: amountMinor(),
  reason: requiredText(500),
});

export const reasonSchema = z.object({
  id: uuid,
  reason: requiredText(500),
});
