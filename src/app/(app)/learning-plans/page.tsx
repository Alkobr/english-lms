import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BookOpenCheck } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { PlanTable } from "@/features/plans/plan-table";
import { PLAN_STATUSES } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";
import { listPlans } from "@/server/queries/plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.learningPlans");
  return { title: t("title") };
}

export default async function LearningPlansPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const filters = { q: str(sp.q), status: str(sp.status) };
  const page = pageOf(sp.page);
  const { rows, total } = await listPlans({ ...filters, page });

  return (
    <div className="space-y-6">
      <PageHeader title={t("pages.learningPlans.title")} description={t("pages.learningPlans.description")} />
      <ListToolbar
        resultCount={total}
        searchLabel={t("list.searchStudentName")}
        filters={[{ param: "status", label: t("plans.filters.status"), options: enumOptions(t, "planStatus", PLAN_STATUSES) }]}
      />
      {rows.length === 0 ? (
        filters.q || filters.status ? (
          <EmptyState title={t("list.noResults")} />
        ) : (
          <EmptyState icon={BookOpenCheck} title={t("plans.empty")} description={t("plans.emptyBody")} />
        )
      ) : (
        <>
          <PlanTable rows={rows} />
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/learning-plans" params={filters} />
        </>
      )}
    </div>
  );
}
