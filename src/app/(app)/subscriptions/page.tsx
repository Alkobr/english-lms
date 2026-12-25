import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Plus, Repeat } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { StatCard, StatGrid } from "@/components/data/stat-card";
import { StatusBadge, type Tone } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NewSubscriptionDialog } from "@/features/finance/dialogs";
import { unpricedEnrollmentOptions } from "@/features/finance/options";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { formatMinor } from "@/lib/money";
import { requireStaff } from "@/server/auth/session";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";
import { listSubscriptions, outstandingTotals } from "@/server/queries/finance";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.subscriptions");
  return { title: t("title") };
}

const subTone: Record<string, Tone> = { active: "success", paused: "warning", cancelled: "neutral", expired: "neutral" };

export default async function SubscriptionsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const filters = { q: str(sp.q), status: str(sp.status), owing: str(sp.owing) };
  const page = pageOf(sp.page);
  const [{ rows, total }, totals, unpriced] = await Promise.all([
    listSubscriptions({ ...filters, page }),
    outstandingTotals(),
    unpricedEnrollmentOptions(locale),
  ]);
  const filtered = Boolean(filters.q || filters.status || filters.owing);
  const money = (v: number | null | undefined) => formatMinor(Number(v ?? 0), locale);

  const newButton = (
    <NewSubscriptionDialog
      enrollmentOptions={unpriced}
      trigger={
        <Button disabled={unpriced.length === 0}>
          <Plus aria-hidden />
          {t("finance.subscription.new")}
        </Button>
      }
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("pages.subscriptions.title")} description={t("pages.subscriptions.description")} actions={newButton} />

      <StatGrid className="md:grid-cols-3 xl:grid-cols-3">
        <StatCard label={t("finance.stats.open")} value={money(totals.open)} context={t("finance.stats.openContext")} />
        <StatCard
          label={t("finance.stats.overdue")}
          value={money(totals.overdue)}
          context={t("finance.stats.overdueContext", { count: totals.overdueCount })}
          href="/subscriptions?owing=overdue"
          tone={totals.overdue > 0 ? "attention" : "default"}
        />
        <StatCard label={t("finance.stats.unpriced")} value={unpriced.length} context={t("finance.stats.unpricedContext")} />
      </StatGrid>

      <ListToolbar
        resultCount={total}
        searchLabel={t("students.searchPlaceholder")}
        filters={[
          {
            param: "status",
            label: t("finance.filters.status"),
            options: ["active", "paused", "cancelled"].map((s) => ({ value: s, label: t(`finance.subStatus.${s}`) })),
          },
          { param: "owing", label: t("finance.filters.owing"), options: [{ value: "overdue", label: t("finance.status.overdue") }] },
        ]}
      />

      {rows.length === 0 ? (
        filtered ? (
          <EmptyState title={t("list.noResults")} />
        ) : (
          <EmptyState icon={Repeat} title={t("finance.subscription.empty")} description={t("finance.subscription.emptyBody")} action={newButton} />
        )
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("finance.columns.student")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("finance.columns.course")}</TableHead>
                  <TableHead>{t("finance.columns.monthly")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("finance.columns.billingDay")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("finance.columns.nextDue")}</TableHead>
                  <TableHead>{t("finance.columns.owed")}</TableHead>
                  <TableHead>{t("finance.columns.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link href={`/subscriptions/${s.id}`} className="font-medium hover:underline" dir="auto">
                        {s.student_name}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {localizedName({ name_en: s.category_name_en, name_ar: s.category_name_ar }, locale)}
                    </TableCell>
                    <TableCell className="tabular-nums">{money(s.monthly_amount_minor)}</TableCell>
                    <TableCell className="hidden tabular-nums sm:table-cell">{s.billing_day}</TableCell>
                    <TableCell className="hidden lg:table-cell">{s.next_due_date ? formatDate(s.next_due_date, locale) : "—"}</TableCell>
                    <TableCell className={Number(s.overdue_count) > 0 ? "font-semibold text-danger tabular-nums" : "tabular-nums"}>
                      {money(s.open_minor)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={Number(s.overdue_count) > 0 ? "danger" : subTone[s.status ?? "active"]}>
                        {Number(s.overdue_count) > 0 ? t("finance.status.overdue") : t(`finance.subStatus.${s.status}`)}
                      </StatusBadge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/subscriptions" params={filters} />
        </>
      )}
    </div>
  );
}
