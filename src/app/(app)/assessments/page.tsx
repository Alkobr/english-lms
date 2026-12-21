import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ClipboardCheck } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { AssessmentTable } from "@/features/assessments/assessment-table";
import { CEFR_LEVELS } from "@/lib/enums";
import { requireStaff } from "@/server/auth/session";
import { listAssessments } from "@/server/queries/assessments";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.assessments");
  return { title: t("title") };
}

export default async function AssessmentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const filters = { q: str(sp.q), level: str(sp.level) };
  const page = pageOf(sp.page);
  const { rows, total } = await listAssessments({ ...filters, page });

  return (
    <div className="space-y-5">
      <PageHeader title={t("pages.assessments.title")} description={t("pages.assessments.description")} />
      <ListToolbar
        searchLabel={t("list.searchStudentName")}
        filters={[{ param: "level", label: t("assessments.filters.level"), options: CEFR_LEVELS.map((l) => ({ value: l, label: l })) }]}
      />
      {rows.length === 0 ? (
        filters.q || filters.level ? (
          <EmptyState title={t("list.noResults")} />
        ) : (
          <EmptyState icon={ClipboardCheck} title={t("assessments.empty")} description={t("assessments.emptyBody")} />
        )
      ) : (
        <>
          <AssessmentTable rows={rows} />
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/assessments" params={filters} />
        </>
      )}
    </div>
  );
}
