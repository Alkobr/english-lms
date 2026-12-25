import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ConfirmButton } from "@/components/data/confirm-button";
import { EmptyState } from "@/components/data/empty-state";
import { StatusBadge } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/layout/panel";
import { Button } from "@/components/ui/button";
import { setSubscriptionStatus } from "@/features/finance/actions";
import { BillingMonths } from "@/features/finance/billing-months";
import { ChangePriceDialog } from "@/features/finance/dialogs";
import { methodOptions } from "@/features/finance/options";
import type { Locale } from "@/i18n/config";
import { businessToday, formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { formatMinor } from "@/lib/money";
import { addMonths } from "@/lib/schedule";
import { requireStaff } from "@/server/auth/session";
import { adjustmentsFor, billingMonths, getSubscription, paymentsFor, subscriptionTerms } from "@/server/queries/finance";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.subscriptions");
  return { title: t("title") };
}

/** The next billing date after today for a billing day (1–28). */
function nextBillingDate(day: number): string {
  const today = businessToday();
  const thisMonth = `${today.slice(0, 8)}${String(day).padStart(2, "0")}`;
  return thisMonth > today ? thisMonth : addMonths(thisMonth, 1);
}

export default async function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const sub = await getSubscription(id);
  if (!sub || !sub.enrollment_id) notFound();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const money = (v: number | null | undefined) => formatMinor(Number(v ?? 0), locale);

  const [terms, months, methods] = await Promise.all([
    subscriptionTerms(sub.enrollment_id),
    billingMonths({ enrollmentId: sub.enrollment_id }),
    methodOptions(locale),
  ]);
  const ids = months.map((m) => m.billing_period_id!);
  const [payments, adjustments] = await Promise.all([paymentsFor({ periodIds: ids }), adjustmentsFor(ids)]);
  const current = !sub.effective_to;
  const editable = current && sub.status !== "cancelled";
  const statusAction = (status: "active" | "paused" | "cancelled") => setSubscriptionStatus.bind(null, { subscription_id: id, status });

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        title={sub.student_name ?? ""}
        description={`${localizedName({ name_en: sub.category_name_en, name_ar: sub.category_name_ar }, locale)} · ${t(`enums.deliveryType.${sub.delivery_type}`)}`}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/students/${sub.student_id}?tab=payments`}>{t("finance.statement.open")}</Link>
            </Button>
            {editable && <ChangePriceDialog subscriptionId={id} nextBillingDate={nextBillingDate(sub.billing_day ?? 1)} />}
            {editable && sub.status === "active" && (
              <ConfirmButton
                label={t("finance.subscription.pause")}
                title={t("finance.subscription.pauseTitle")}
                description={t("finance.subscription.pauseBody")}
                confirmLabel={t("finance.subscription.pause")}
                action={statusAction("paused")}
                successMessage={t("finance.toast.saved")}
              />
            )}
            {editable && sub.status === "paused" && (
              <ConfirmButton
                label={t("finance.subscription.resume")}
                title={t("finance.subscription.resumeTitle")}
                description={t("finance.subscription.resumeBody")}
                confirmLabel={t("finance.subscription.resume")}
                action={statusAction("active")}
                successMessage={t("finance.toast.saved")}
              />
            )}
            {editable && (
              <ConfirmButton
                label={t("finance.subscription.cancel")}
                title={t("finance.subscription.cancelTitle")}
                description={t("finance.subscription.cancelBody")}
                confirmLabel={t("finance.subscription.cancel")}
                action={statusAction("cancelled")}
                successMessage={t("finance.toast.saved")}
                variant="destructive"
              />
            )}
          </>
        }
      />

      <Section title={t("finance.subscription.terms")} description={t("finance.subscription.termsHint")}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {terms.map((term) => (
            <li key={term.id} className={`rounded-lg border bg-card p-4 shadow-card ${term.id === id ? "ring-2 ring-primary/30" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-2xl font-semibold tabular-nums">{money(term.monthly_amount_minor)}</p>
                <StatusBadge tone={term.effective_to ? "neutral" : term.status === "active" ? "success" : "warning"}>
                  {term.effective_to ? t("finance.subscription.ended") : t(`finance.subStatus.${term.status}`)}
                </StatusBadge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("finance.subscription.fromTo", {
                  from: formatDate(term.effective_from, locale),
                  to: term.effective_to ? formatDate(term.effective_to, locale) : t("finance.subscription.now"),
                })}
              </p>
              <p className="text-sm text-muted-foreground">{t("finance.subscription.billedOn", { day: term.billing_day ?? 1 })}</p>
              {term.pricing_notes && <p className="mt-2 text-sm" dir="auto">{term.pricing_notes}</p>}
            </li>
          ))}
        </ol>
      </Section>

      <Section title={t("finance.month.title")} description={t("finance.month.hint")}>
        {months.length === 0 ? (
          <EmptyState compact title={t("finance.month.empty")} description={t("finance.month.emptyBody")} />
        ) : (
          <BillingMonths months={months} payments={payments} adjustments={adjustments} methods={methods} />
        )}
      </Section>
    </div>
  );
}
