import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { GraduationCap, Plus, UsersRound } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { TabLinks } from "@/components/layout/tab-links";
import { Button } from "@/components/ui/button";
import { EnrollmentTable } from "@/features/enrollments/enrollment-table";
import { GroupTable } from "@/features/groups/group-table";
import type { Locale } from "@/i18n/config";
import { DELIVERY_TYPES, ENROLLMENT_STATUSES, GROUP_STATUSES } from "@/lib/enums";
import { enumOptions, localizedName } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";
import { listEnrollments } from "@/server/queries/enrollments";
import { listGroups } from "@/server/queries/groups";
import { activeCategories } from "@/server/queries/students";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.courses");
  return { title: t("title") };
}

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const tab = str(sp.tab) === "groups" ? "groups" : "enrollments";
  const page = pageOf(sp.page);
  const categories = await activeCategories();
  const categoryFilter = {
    param: "category",
    label: t("enrollments.filters.category"),
    options: categories.map((c) => ({ value: c.id, label: localizedName(c, locale) })),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("pages.courses.title")}
        description={t("pages.courses.description")}
        actions={
          tab === "groups" && (
            <Button size="sm" asChild>
              <Link href="/courses/groups/new">
                <Plus aria-hidden />
                {t("groups.new")}
              </Link>
            </Button>
          )
        }
      />
      <TabLinks
        label={t("pages.courses.title")}
        basePath="/courses"
        active={tab}
        tabs={[
          { key: "enrollments", label: t("courses.tabs.enrollments") },
          { key: "groups", label: t("courses.tabs.groups") },
        ]}
      />
      {tab === "enrollments" ? <EnrollmentsTab sp={sp} page={page} categoryFilter={categoryFilter} /> : <GroupsTab sp={sp} page={page} categoryFilter={categoryFilter} />}
    </div>
  );
}

type Filter = { param: string; label: string; options: { value: string; label: string }[] };
type Sp = Awaited<SearchParams>;

async function EnrollmentsTab({ sp, page, categoryFilter }: { sp: Sp; page: number; categoryFilter: Filter }) {
  const t = await getTranslations();
  const filters = { q: str(sp.q), status: str(sp.status), type: str(sp.type), category: str(sp.category) };
  const { rows, total } = await listEnrollments({ ...filters, page });
  const filtered = Object.values(filters).some(Boolean);
  return (
    <>
      <ListToolbar
        resultCount={total}
        searchLabel={t("list.searchStudentName")}
        filters={[
          { param: "status", label: t("enrollments.filters.status"), options: enumOptions(t, "enrollmentStatus", ENROLLMENT_STATUSES) },
          { param: "type", label: t("enrollments.filters.type"), options: enumOptions(t, "deliveryType", DELIVERY_TYPES) },
          categoryFilter,
        ]}
      />
      {rows.length === 0 ? (
        filtered ? (
          <EmptyState title={t("list.noResults")} />
        ) : (
          <EmptyState icon={GraduationCap} title={t("enrollments.empty")} description={t("enrollments.emptyBody")} />
        )
      ) : (
        <>
          <EnrollmentTable rows={rows} />
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/courses" params={{ ...filters }} />
        </>
      )}
    </>
  );
}

async function GroupsTab({ sp, page, categoryFilter }: { sp: Sp; page: number; categoryFilter: Filter }) {
  const t = await getTranslations();
  const filters = { q: str(sp.q), status: str(sp.status), category: str(sp.category) };
  const { rows, total } = await listGroups({ ...filters, page });
  const filtered = Object.values(filters).some(Boolean);
  return (
    <>
      <ListToolbar
        resultCount={total}
        searchLabel={t("groups.searchPlaceholder")}
        filters={[{ param: "status", label: t("groups.columns.status"), options: enumOptions(t, "groupStatus", GROUP_STATUSES) }, categoryFilter]}
      />
      {rows.length === 0 ? (
        filtered ? (
          <EmptyState title={t("list.noResults")} />
        ) : (
          <EmptyState icon={UsersRound} title={t("groups.empty")} description={t("groups.emptyBody")} />
        )
      ) : (
        <>
          <GroupTable rows={rows} />
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/courses" params={{ tab: "groups", ...filters }} />
        </>
      )}
    </>
  );
}
