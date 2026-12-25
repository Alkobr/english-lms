import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight, Wallet } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { StatCard, StatGrid } from "@/components/data/stat-card";
import { StatusBadge } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/layout/panel";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { voidPayment } from "@/features/finance/actions";
import { BillingMonths, monthLabel } from "@/features/finance/billing-months";
import { ReasonDialog } from "@/features/finance/dialogs";
import { methodOptions } from "@/features/finance/options";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { formatMinor } from "@/lib/money";
import { cn } from "@/lib/utils";
import { requireStaff } from "@/server/auth/session";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";
import { adjustmentsFor, listPayments, outstandingTotals, overdueMonths, paymentsFor } from "@/server/queries/finance";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.payments");
  return { title: t("title") };
}

function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function PaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const filters = { q: str(sp.q), month: str(sp.month), voided: str(sp.voided) };
  const page = pageOf(sp.page);
  const [{ rows, total, month, received }, totals, overdue, methods] = await Promise.all([
    listPayments({ ...filters, page }),
    outstandingTotals(),
    overdueMonths(8),
    methodOptions(locale),
  ]);
  const overdueIds = overdue.map((m) => m.billing_period_id!);
  const [overduePayments, overdueAdjustments] = await Promise.all([paymentsFor({ periodIds: overdueIds }), adjustmentsFor(overdueIds)]);
  const money = (v: number | null | undefined) => formatMinor(Number(v ?? 0), locale);
  const monthName = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
  const monthHref = (m: string) => `/payments?${new URLSearchParams({ ...(filters.q ? { q: filters.q } : {}), month: m }).toString()}`;
  const Prev = locale === "ar" ? ChevronRight : ChevronLeft;
  const Next = locale === "ar" ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-8">
      <PageHeader title={t("pages.payments.title")} description={t("pages.payments.description")} />

      <StatGrid className="md:grid-cols-3 xl:grid-cols-3">
        <StatCard label={t("finance.stats.received", { month: monthName })} value={money(received)} />
        <StatCard label={t("finance.stats.open")} value={money(totals.open)} context={t("finance.stats.openContext")} />
        <StatCard
          label={t("finance.stats.overdue")}
          value={money(totals.overdue)}
          context={t("finance.stats.overdueContext", { count: totals.overdueCount })}
          tone={totals.overdue > 0 ? "attention" : "default"}
        />
      </StatGrid>

      {overdue.length > 0 && (
        <Section id="overdue" title={t("finance.overdue.title")} description={t("finance.overdue.hint")}>
          <BillingMonths months={overdue} payments={overduePayments} adjustments={overdueAdjustments} methods={methods} showStudent />
        </Section>
      )}

      <Section
        id="received"
        title={t("finance.payment.listTitle")}
        actions={
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" asChild>
              <Link href={monthHref(shiftMonth(month, -1))} aria-label={t("finance.payment.prevMonth")}>
                <Prev aria-hidden />
              </Link>
            </Button>
            <span className="min-w-32 text-center text-sm font-medium">{monthName}</span>
            <Button variant="ghost" size="icon-sm" asChild>
              <Link href={monthHref(shiftMonth(month, 1))} aria-label={t("finance.payment.nextMonth")}>
                <Next aria-hidden />
              </Link>
            </Button>
          </div>
        }
      >
        <ListToolbar
          resultCount={total}
          searchLabel={t("students.searchPlaceholder")}
          filters={[{ param: "voided", label: t("finance.filters.voided"), options: [{ value: "show", label: t("finance.filters.showVoided") }] }]}
        />
        {rows.length === 0 ? (
          <EmptyState icon={Wallet} title={t("finance.payment.empty", { month: monthName })} description={t("finance.payment.emptyBody")} />
        ) : (
          <>
            <div className="overflow-hidden rounded-lg border bg-card shadow-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("finance.columns.paidOn")}</TableHead>
                    <TableHead>{t("finance.columns.student")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("finance.columns.forMonth")}</TableHead>
                    <TableHead className="hidden sm:table-cell">{t("finance.columns.method")}</TableHead>
                    <TableHead>{t("finance.columns.amount")}</TableHead>
                    <TableHead className="w-24">
                      <span className="sr-only">{t("finance.void")}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => (
                    <TableRow key={p.id} className={cn(p.voided_at && "text-muted-foreground")}>
                      <TableCell className="tabular-nums">{formatDate(p.paid_on, locale)}</TableCell>
                      <TableCell>
                        <Link href={`/students/${p.student_id}?tab=payments`} className="font-medium hover:underline" dir="auto">
                          {p.student_name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{localizedName({ name_en: p.category_name_en, name_ar: p.category_name_ar }, locale)}</p>
                      </TableCell>
                      <TableCell className="hidden tabular-nums md:table-cell">{monthLabel(p, locale)}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {localizedName({ name_en: p.method_name_en, name_ar: p.method_name_ar }, locale)}
                        {p.reference && <span className="block text-xs text-muted-foreground" dir="auto">{p.reference}</span>}
                      </TableCell>
                      <TableCell className={cn("font-semibold tabular-nums", p.voided_at && "line-through")}>{money(p.amount_minor)}</TableCell>
                      <TableCell>
                        {p.voided_at ? (
                          <StatusBadge tone="neutral">{t("finance.voided")}</StatusBadge>
                        ) : (
                          <ReasonDialog
                            id={p.id!}
                            label={t("finance.void")}
                            title={t("finance.payment.voidTitle")}
                            description={t("finance.payment.voidHint")}
                            confirmLabel={t("finance.void")}
                            action={voidPayment}
                            successMessage={t("finance.toast.voided")}
                            destructive
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/payments" params={{ ...filters, month }} />
          </>
        )}
      </Section>
    </div>
  );
}
