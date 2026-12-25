"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ComboboxField, SegmentedField, type ChoiceOption } from "@/components/forms/choice-fields";
import { DateField, SelectField, TextareaField, TextField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import type { ActionResult } from "@/lib/action-result";
import { businessToday } from "@/lib/dates";
import { addAdjustment, changePrice, createSubscription, recordPayment } from "./actions";
import { adjustmentSchema, changePriceSchema, paymentSchema, reasonSchema, subscriptionSchema } from "./schemas";

function Footer({ pending, onCancel, submit }: { pending: boolean; onCancel: () => void; submit: string }) {
  const t = useTranslations();
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>{t("actions.cancel")}</Button>
      <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : submit}</Button>
    </DialogFooter>
  );
}

const shekel = (label: string) => `${label} (₪)`;

/** Sets the monthly price for an enrollment. The billing day defaults to the start day (max 28). */
export function NewSubscriptionDialog({
  enrollmentId,
  enrollmentOptions,
  defaultFrom,
  trigger,
}: {
  enrollmentId?: string;
  enrollmentOptions?: (ChoiceOption & { from: string })[];
  defaultFrom?: string | null;
  trigger: React.ReactNode;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const from = defaultFrom ?? businessToday();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: subscriptionSchema,
    defaultValues: {
      enrollment_id: enrollmentId ?? "",
      monthly_amount: "",
      billing_day: Math.min(Number(from.slice(8, 10)), 28),
      effective_from: from,
      expected_sessions_per_cycle: null,
      pricing_notes: "",
    },
    action: createSubscription,
    successMessage: t("finance.toast.subscriptionCreated"),
    onSuccess: (data) => {
      setOpen(false);
      form.reset();
      if (!enrollmentId && data?.id) router.push(`/subscriptions/${data.id}`);
      else router.refresh();
    },
  });

  const onEnrollment = (value: string) => {
    const picked = enrollmentOptions?.find((o) => o.value === value);
    if (picked) {
      form.setValue("effective_from", picked.from);
      form.setValue("billing_day", Math.min(Number(picked.from.slice(8, 10)), 28));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("finance.subscription.new")}</DialogTitle>
            <DialogDescription>{t("finance.subscription.newHint")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            {enrollmentOptions && (
              <div className="sm:col-span-2">
                <ComboboxField
                  control={form.control}
                  name="enrollment_id"
                  required
                  label={t("finance.fields.enrollment")}
                  placeholder={t("finance.subscription.pickEnrollment")}
                  options={enrollmentOptions}
                  onValueChange={onEnrollment}
                  error={errorOf("enrollment_id")}
                />
              </div>
            )}
            <TextField register={form.register} name="monthly_amount" inputMode="decimal" dir="ltr" required label={shekel(t("finance.fields.monthlyAmount"))} error={errorOf("monthly_amount")} />
            <DateField control={form.control} name="effective_from" required label={t("finance.fields.effectiveFrom")} error={errorOf("effective_from")} />
            <TextField register={form.register} name="billing_day" type="number" inputMode="numeric" required label={t("finance.fields.billingDay")} description={t("finance.subscription.billingDayHint")} error={errorOf("billing_day")} />
            <TextField register={form.register} name="expected_sessions_per_cycle" type="number" inputMode="numeric" label={t("finance.fields.sessionsPerMonth")} error={errorOf("expected_sessions_per_cycle")} />
            <TextareaField register={form.register} name="pricing_notes" label={t("finance.fields.notes")} error={errorOf("pricing_notes")} className="sm:col-span-2" />
          </div>
          <Footer pending={pending} onCancel={() => setOpen(false)} submit={t("finance.subscription.create")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** New price from a billing date. Months before keep their price; history is never rewritten. */
export function ChangePriceDialog({ subscriptionId, nextBillingDate }: { subscriptionId: string; nextBillingDate: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: changePriceSchema,
    defaultValues: { subscription_id: subscriptionId, from: nextBillingDate, monthly_amount: "", notes: "" },
    action: changePrice,
    successMessage: t("finance.toast.priceChanged"),
    onSuccess: (data) => {
      setOpen(false);
      if (data?.id) router.push(`/subscriptions/${data.id}`);
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">{t("finance.subscription.changePrice")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("finance.subscription.changePrice")}</DialogTitle>
            <DialogDescription>{t("finance.subscription.changePriceHint")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField register={form.register} name="monthly_amount" inputMode="decimal" dir="ltr" required label={shekel(t("finance.fields.newAmount"))} error={errorOf("monthly_amount")} />
            <DateField control={form.control} name="from" required label={t("finance.fields.changeFrom")} description={t("finance.subscription.changeFromHint")} error={errorOf("from")} />
            <TextareaField register={form.register} name="notes" label={t("finance.fields.notes")} error={errorOf("notes")} className="sm:col-span-2" />
          </div>
          <Footer pending={pending} onCancel={() => setOpen(false)} submit={t("actions.save")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

export type MonthRef = { id: string; label: string; remainingMinor: number; remainingText: string };

/** Records money received for one month. Defaults to the full amount still owed, paid today. */
export function RecordPaymentDialog({ month, methods, size = "sm" }: { month: MonthRef; methods: Option[]; size?: "sm" | "default" }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [askDuplicate, setAskDuplicate] = useState(false);
  const fresh = () => ({
    billing_period_id: month.id,
    amount: (month.remainingMinor / 100).toFixed(month.remainingMinor % 100 === 0 ? 0 : 2),
    paid_on: businessToday(),
    payment_method_id: methods[0]?.value ?? "",
    reference: "",
    notes: "",
    idempotency_key: crypto.randomUUID(),
    confirm_duplicate: false,
  });
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: paymentSchema,
    defaultValues: fresh(),
    action: recordPayment,
    successMessage: t("finance.toast.paymentRecorded"),
    onError: (error) => {
      if (error === "finance.possibleDuplicate") {
        setAskDuplicate(true);
        return true;
      }
    },
    onSuccess: () => {
      setOpen(false);
      setAskDuplicate(false);
      router.refresh();
    },
  });
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          form.reset(fresh());
          setAskDuplicate(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size={size}>{t("finance.payment.record")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("finance.payment.record")}</DialogTitle>
            <DialogDescription>{t("finance.payment.recordHint", { month: month.label, remaining: month.remainingText })}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField register={form.register} name="amount" inputMode="decimal" dir="ltr" required label={shekel(t("finance.fields.amount"))} error={errorOf("amount")} />
            <DateField control={form.control} name="paid_on" required label={t("finance.fields.paidOn")} error={errorOf("paid_on")} />
            <SelectField control={form.control} name="payment_method_id" required label={t("finance.fields.method")} options={methods} error={errorOf("payment_method_id")} />
            <TextField register={form.register} name="reference" label={t("finance.fields.reference")} description={t("finance.payment.referenceHint")} error={errorOf("reference")} />
            <TextareaField register={form.register} name="notes" label={t("finance.fields.notes")} error={errorOf("notes")} className="sm:col-span-2" />
          </div>
          {askDuplicate && (
            <div role="alert" className="rounded-md border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
              <p>{t("finance.payment.duplicateWarning")}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-2"
                disabled={pending}
                onClick={() => {
                  form.setValue("confirm_duplicate", true);
                  void onSubmit();
                }}
              >
                {t("finance.payment.saveAnyway")}
              </Button>
            </div>
          )}
          <Footer pending={pending} onCancel={() => setOpen(false)} submit={t("finance.payment.save")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** A discount (lowers what is owed) or an extra charge, always with a reason. */
export function AdjustmentDialog({ monthId, monthLabel }: { monthId: string; monthLabel: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: adjustmentSchema,
    defaultValues: { billing_period_id: monthId, kind: "discount", amount: "", reason: "" },
    action: addAdjustment,
    successMessage: t("finance.toast.adjustmentAdded"),
    onSuccess: () => {
      setOpen(false);
      form.reset();
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">{t("finance.adjustment.add")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("finance.adjustment.add")}</DialogTitle>
            <DialogDescription>{t("finance.adjustment.hint", { month: monthLabel })}</DialogDescription>
          </DialogHeader>
          <SegmentedField
            control={form.control}
            name="kind"
            label={t("finance.fields.kind")}
            options={[
              { value: "discount", label: t("finance.adjustment.discount"), hint: t("finance.adjustment.discountHint") },
              { value: "charge", label: t("finance.adjustment.charge"), hint: t("finance.adjustment.chargeHint") },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField register={form.register} name="amount" inputMode="decimal" dir="ltr" required label={shekel(t("finance.fields.amount"))} error={errorOf("amount")} />
            <TextField register={form.register} name="reason" required label={t("finance.fields.reason")} error={errorOf("reason")} />
          </div>
          <Footer pending={pending} onCancel={() => setOpen(false)} submit={t("actions.save")} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Any "undo with a reason" step: void a payment, void a month, waive a month, void an adjustment. */
export function ReasonDialog({
  id,
  label,
  title,
  description,
  confirmLabel,
  action,
  successMessage,
  destructive = false,
}: {
  id: string;
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  action: (input: unknown) => Promise<ActionResult<unknown>>;
  successMessage: string;
  destructive?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: reasonSchema,
    defaultValues: { id, reason: "" },
    action,
    successMessage,
    onSuccess: () => {
      setOpen(false);
      form.reset();
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className={destructive ? "text-danger hover:text-danger" : undefined}>{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <TextField register={form.register} name="reason" required label={t("finance.fields.reason")} error={errorOf("reason")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending}>{confirmLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
