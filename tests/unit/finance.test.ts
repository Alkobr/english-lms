import { describe, expect, it } from "vitest";
import { adjustmentSchema, amountMinor, paymentSchema, subscriptionSchema } from "@/features/finance/schemas";
import { businessToday } from "@/lib/dates";
import { addDays } from "@/lib/schedule";

const id = "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c";

describe("money typed in shekels becomes whole agorot", () => {
  it("parses common inputs", () => {
    expect(amountMinor().parse("250")).toBe(25000);
    expect(amountMinor().parse("250.5")).toBe(25050);
    expect(amountMinor().parse("250,50")).toBe(25050);
    expect(amountMinor().parse(" 99.99 ")).toBe(9999);
  });
  it("refuses zero, words and too many decimals", () => {
    for (const bad of ["0", "abc", "1.234", "-5"]) expect(amountMinor().safeParse(bad).success).toBe(false);
    expect(amountMinor().safeParse("").error?.issues[0].message).toBe("required");
  });
});

describe("finance forms", () => {
  it("caps the billing day at 28", () => {
    const base = { enrollment_id: id, monthly_amount: "300", effective_from: "2026-12-15" };
    expect(subscriptionSchema.safeParse({ ...base, billing_day: 15 }).success).toBe(true);
    const r = subscriptionSchema.safeParse({ ...base, billing_day: 31 });
    expect(r.error?.issues[0].message).toBe("billingDay");
  });

  it("refuses a payment dated in the future", () => {
    const p = { billing_period_id: id, amount: "100", payment_method_id: id, idempotency_key: id };
    expect(paymentSchema.safeParse({ ...p, paid_on: businessToday() }).success).toBe(true);
    const r = paymentSchema.safeParse({ ...p, paid_on: addDays(businessToday(), 1) });
    expect(r.error?.issues[0].message).toBe("futureDate");
  });

  it("needs a reason for every discount or charge", () => {
    expect(adjustmentSchema.safeParse({ billing_period_id: id, kind: "discount", amount: "50", reason: " " }).success).toBe(false);
    expect(adjustmentSchema.parse({ billing_period_id: id, kind: "charge", amount: "50", reason: "Books" }).amount).toBe(5000);
  });
});
