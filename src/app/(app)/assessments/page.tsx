import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ClipboardCheck, Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { StatCard, StatGrid } from "@/components/data/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { AssessmentTable } from "@/features/assessments/assessment-table";
import { businessToday } from "@/lib/dates";
import { ASSESSMENT_KINDS, CEFR_LEVELS } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { assessmentOverview, listAssessments } from "@/server/queries/assessments";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.assessments");
  return { title: t("title") };
}

export default async function AssessmentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const filters = { q: str(sp.q), level: str(sp.level), kind: str(sp.kind), from: str(sp.from), to: str(sp.to) };
  const page = pageOf(sp.page);
  const [{ rows, total }, overview] = await Promise.all([
    listAssessments({ ...filters, page }),
    assessmentOverview(`${businessToday().slice(0, 8)}01`),
  ]);
  const filtered = Boolean(filters.q || filters.level || filters.kind || filters.from || filters.to);

  const waitingAction = (
    <Button asChild>
      <Link href="/students?status=prospect">
        <ClipboardCheck aria-hidden />
        {t("assessments.assessStudent")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("pages.assessments.title")} description={t("pages.assessments.description")} actions={overview.total > 0 ? waitingAction : undefined} />

      {overview.total === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={t("assessments.empty")}
          description={t("assessments.emptyGuide")}
          action={
            <>
              {overview.waiting > 0 && waitingAction}
              <Button variant={overview.waiting > 0 ? "outline" : "default"} asChild>
                <Link href="/students/new">
                  <Plus aria-hidden />
                  {t("students.new")}
                </Link>
              </Button>
            </>
          }
        />
      ) : (
        <>
          <StatGrid className="md:grid-cols-4 xl:grid-cols-4">
            <StatCard label={t("assessments.overview.total")} value={overview.total} />
            <StatCard label={t("assessments.overview.thisMonth")} value={overview.thisMonth} />
            <StatCard label={t("assessments.overview.followUps")} value={overview.followUps} context={t("assessments.overview.followUpsContext")} href="/assessments?kind=follow_up" />
            <StatCard
              label={t("assessments.overview.waiting")}
              value={overview.waiting}
              context={t("assessments.overview.waitingContext")}
              href="/students?status=prospect"
              tone="attention"
            />
          </StatGrid>

          <div className="space-y-3">
            <ListToolbar
              searchLabel={t("list.searchStudentName")}
              filters={[
                { param: "level", label: t("assessments.filters.level"), options: CEFR_LEVELS.map((l) => ({ value: l, label: l })) },
                { param: "kind", label: t("assessments.filters.kind"), options: enumOptions(t, "assessmentKind", ASSESSMENT_KINDS) },
              ]}
              dateRange={{ from: "from", to: "to" }}
              resultCount={total}
            />
            {rows.length === 0 ? (
              <EmptyState compact title={filtered ? t("list.noResults") : t("assessments.empty")} />
            ) : (
              <>
                <AssessmentTable rows={rows} detailed />
                <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/assessments" params={filters} />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
