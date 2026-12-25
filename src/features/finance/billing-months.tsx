import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { StatusBadge, type Tone } from "@/components/data/status-badge";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { formatMinor } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";
import { voidAdjustment, voidMonth, voidPayment, waiveMonth } from "./actions";
import { AdjustmentDialog, ReasonDialog, RecordPaymentDialog } from "./dialogs";

type Month = Database["public"]["Views"]["billing_month_list"]["Row"];
type Payment = Database["public"]["Views"]["payment_list"]["Row"];
type Adjustment = { id: string; billing_period_id: string; amount_minor: number; reason: string; voided_at: string | null; void_reason: string | null };

export const monthTone: Record<string, Tone> = { paid: "success", partial: "info", pending: "neutral", overdue: "danger", waived: "neutral" };

export function monthLabel(m: { period_start: string | null; period_end: string | null }, locale: Locale) {
  return `${formatDate(m.period_start, locale)} – ${formatDate(m.period_end, locale)}`;
}

/**
 * Billing months as cards: what was owed, what came in, what is left, and every line behind it
 * (discounts, extra charges, payments, voided ones struck through). Actions sit next to the month.
 */
export async function BillingMonths({
  months,
  payments,
  adjustments,
  methods,
  showStudent = false,
  readOnly = false,
}: {
  months: Month[];
  payments: Payment[];
  adjustments: Adjustment[];
  methods: { value: string; label: string }[];
  showStudent?: boolean;
  readOnly?: boolean;
}) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const money = (v: number | null | undefined) => formatMinor(Number(v ?? 0), locale);

  return (
    <ol className="space-y-3">
      {months.map((m) => {
        const id = m.billing_period_id!;
        const label = monthLabel(m, locale);
        const status = m.status ?? "pending";
        const lines = [
          ...adjustments.filter((a) => a.billing_period_id === id).map((a) => ({ kind: "adj" as const, a })),
          ...payments.filter((p) => p.billing_period_id === id).map((p) => ({ kind: "pay" as const, p })),
        ];
        const open = status === "pending" || status === "partial" || status === "overdue";
        return (
          <li key={id} className="rounded-lg border bg-card shadow-card">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:px-5">
              <div className="min-w-48 flex-1">
                {showStudent && (
                  <Link href={`/students/${m.student_id}?tab=payments`} className="font-semibold hover:underline" dir="auto">
                    {m.student_name}
                  </Link>
                )}
                <p className={cn("tabular-nums", showStudent ? "text-sm text-muted-foreground" : "font-semibold")}>{label}</p>
                <p className="text-xs text-muted-foreground">
                  {localizedName({ name_en: m.category_name_en, name_ar: m.category_name_ar }, locale)} · {t("finance.month.dueOn", { date: formatDate(m.due_date, locale) })}
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-6 text-sm tabular-nums">
                <div>
                  <dt className="text-xs text-muted-foreground">{t("finance.month.owed")}</dt>
                  <dd className="font-medium">{money(m.total_due_minor)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("finance.month.paid")}</dt>
                  <dd className="font-medium">{money(m.paid_minor)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("finance.month.left")}</dt>
                  <dd className={cn("font-semibold", status === "overdue" && "text-danger")}>{status === "waived" ? "—" : money(m.remaining_minor)}</dd>
                </div>
              </dl>
              <div className="flex items-center gap-2">
                <StatusBadge tone={monthTone[status]}>{t(`finance.status.${status}`)}</StatusBadge>
                {!readOnly && open && (
                  <RecordPaymentDialog
                    month={{ id, label, remainingMinor: Number(m.remaining_minor ?? 0), remainingText: money(m.remaining_minor) }}
                    methods={methods}
                  />
                )}
              </div>
            </div>
            {(lines.length > 0 || m.waive_reason || !readOnly) && (
              <div className="border-t px-4 py-2 sm:px-5">
                {m.waive_reason && <p className="py-1 text-sm text-muted-foreground">{t("finance.month.waivedBecause", { reason: m.waive_reason })}</p>}
                {lines.length > 0 && (
                  <ul className="divide-y text-sm">
                    {lines.map((line) =>
                      line.kind === "adj" ? (
                        <li key={line.a.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 py-2", line.a.voided_at && "text-muted-foreground line-through")}>
                          <span className="w-28 shrink-0 text-xs text-muted-foreground">{line.a.amount_minor < 0 ? t("finance.adjustment.discount") : t("finance.adjustment.charge")}</span>
                          <span className="tabular-nums font-medium" dir="ltr">{money(line.a.amount_minor)}</span>
                          <span className="min-w-0 flex-1 truncate" dir="auto">{line.a.reason}</span>
                          {line.a.voided_at ? (
                            <span className="text-xs no-underline">{t("finance.voidedBecause", { reason: line.a.void_reason ?? "" })}</span>
                          ) : (
                            !readOnly && (
                              <ReasonDialog
                                id={line.a.id}
                                label={t("finance.void")}
                                title={t("finance.adjustment.voidTitle")}
                                description={t("finance.voidHint")}
                                confirmLabel={t("finance.void")}
                                action={voidAdjustment}
                                successMessage={t("finance.toast.voided")}
                                destructive
                              />
                            )
                          )}
                        </li>
                      ) : (
                        <li key={line.p.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 py-2", line.p.voided_at && "text-muted-foreground")}>
                          <span className="w-28 shrink-0 text-xs text-muted-foreground">{t("finance.payment.one")}</span>
                          <span className={cn("tabular-nums font-medium text-success", line.p.voided_at && "text-muted-foreground line-through")}>{money(line.p.amount_minor)}</span>
                          <span className="text-muted-foreground">
                            {formatDate(line.p.paid_on, locale)} · {localizedName({ name_en: line.p.method_name_en, name_ar: line.p.method_name_ar }, locale)}
                            {line.p.reference && <> · <bdi>{line.p.reference}</bdi></>}
                          </span>
                          <span className="flex-1" />
                          {line.p.voided_at ? (
                            <span className="text-xs">{t("finance.voidedBecause", { reason: line.p.void_reason ?? "" })}</span>
                          ) : (
                            !readOnly && (
                              <ReasonDialog
                                id={line.p.id!}
                                label={t("finance.void")}
                                title={t("finance.payment.voidTitle")}
                                description={t("finance.payment.voidHint")}
                                confirmLabel={t("finance.void")}
                                action={voidPayment}
                                successMessage={t("finance.toast.voided")}
                                destructive
                              />
                            )
                          )}
                        </li>
                      ),
                    )}
                  </ul>
                )}
                {!readOnly && status !== "waived" && (
                  <div className="flex flex-wrap gap-1 py-1">
                    <AdjustmentDialog monthId={id} monthLabel={label} />
                    {status !== "paid" && (
                      <ReasonDialog
                        id={id}
                        label={t("finance.month.waive")}
                        title={t("finance.month.waiveTitle")}
                        description={t("finance.month.waiveHint")}
                        confirmLabel={t("finance.month.waive")}
                        action={waiveMonth}
                        successMessage={t("finance.toast.waived")}
                      />
                    )}
                    {Number(m.paid_minor ?? 0) === 0 && (
                      <ReasonDialog
                        id={id}
                        label={t("finance.month.void")}
                        title={t("finance.month.voidTitle")}
                        description={t("finance.month.voidHint")}
                        confirmLabel={t("finance.month.void")}
                        action={voidMonth}
                        successMessage={t("finance.toast.voided")}
                        destructive
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
