import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { StatCard, StatGrid } from "@/components/data/stat-card";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { businessToday, formatDate } from "@/lib/dates";
import { formatMinor } from "@/lib/money";
import { adjustmentsFor, billingMonths, paymentsFor } from "@/server/queries/finance";
import { BillingMonths } from "./billing-months";
import { methodOptions } from "./options";
import { PrintButton } from "./print-button";

/**
 * The student's financial statement: every month charged, every discount, every payment,
 * and the balance, all computed from records. Prints cleanly (actions hide on paper).
 */
export async function StudentStatement({ studentId, studentName }: { studentId: string; studentName: string }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const money = (v: number) => formatMinor(v, locale);
  const [months, methods] = await Promise.all([billingMonths({ studentId }), methodOptions(locale)]);
  const ids = months.map((m) => m.billing_period_id!);
  const [payments, adjustments] = await Promise.all([paymentsFor({ periodIds: ids }), adjustmentsFor(ids)]);

  if (months.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title={t("finance.statement.empty")}
        description={t("finance.statement.emptyBody")}
        action={
          <Button asChild variant="outline">
            <Link href="/subscriptions">{t("pages.subscriptions.title")}</Link>
          </Button>
        }
      />
    );
  }

  const counted = months.filter((m) => m.status !== "waived");
  const charged = counted.reduce((a, m) => a + Number(m.total_due_minor ?? 0), 0);
  const paid = months.reduce((a, m) => a + Number(m.paid_minor ?? 0), 0);
  const left = counted.reduce((a, m) => a + Number(m.remaining_minor ?? 0), 0);
  const overdue = months.filter((m) => m.status === "overdue");

  return (
    <div className="space-y-5 print:space-y-3">
      <div className="hidden print:block">
        <h2 className="text-xl font-semibold" dir="auto">{studentName}</h2>
        <p className="text-sm">{t("finance.statement.printedOn", { date: formatDate(businessToday(), locale) })}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-muted-foreground">{t("finance.statement.hint")}</p>
        <PrintButton label={t("finance.statement.print")} />
      </div>
      <StatGrid className="md:grid-cols-4 xl:grid-cols-4">
        <StatCard label={t("finance.statement.charged")} value={money(charged)} />
        <StatCard label={t("finance.statement.paid")} value={money(paid)} />
        <StatCard label={t("finance.statement.left")} value={money(left)} tone={left > 0 ? "attention" : "default"} />
        <StatCard
          label={t("finance.statement.overdue")}
          value={overdue.length}
          context={overdue.length > 0 ? money(overdue.reduce((a, m) => a + Number(m.remaining_minor ?? 0), 0)) : undefined}
          tone={overdue.length > 0 ? "attention" : "default"}
        />
      </StatGrid>
      <BillingMonths months={months} payments={payments} adjustments={adjustments} methods={methods} />
    </div>
  );
}
