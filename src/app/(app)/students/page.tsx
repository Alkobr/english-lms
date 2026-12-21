import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Plus, Users } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { Pagination } from "@/components/data/pagination";
import { SortHeader } from "@/components/data/sort-header";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { CEFR_LEVELS, DELIVERY_TYPES, STUDENT_STATUSES } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { PAGE_SIZE, pageOf, str, type SearchParams } from "@/server/queries/common";
import { listStudents } from "@/server/queries/students";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.students");
  return { title: t("title") };
}

export default async function StudentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const filters = {
    q: str(sp.q),
    status: str(sp.status),
    level: str(sp.level),
    type: str(sp.type),
    sort: str(sp.sort),
    dir: str(sp.dir),
  };
  const page = pageOf(sp.page);
  const { rows, total, sort, dir } = await listStudents({ ...filters, page });
  const filtered = Boolean(filters.q || filters.status || filters.level || filters.type);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("pages.students.title")}
        description={t("pages.students.description")}
        actions={
          <Button asChild>
            <Link href="/students/new">
              <Plus aria-hidden />
              {t("students.new")}
            </Link>
          </Button>
        }
      />

      <ListToolbar
        searchLabel={t("students.searchPlaceholder")}
        filters={[
          { param: "status", label: t("students.filters.status"), options: enumOptions(t, "studentStatus", STUDENT_STATUSES) },
          { param: "level", label: t("students.filters.level"), options: CEFR_LEVELS.map((l) => ({ value: l, label: l })) },
          { param: "type", label: t("students.filters.type"), options: enumOptions(t, "deliveryType", DELIVERY_TYPES) },
        ]}
      />

      {rows.length === 0 ? (
        filtered ? (
          <EmptyState title={t("list.noResults")} />
        ) : (
          <EmptyState
            icon={Users}
            title={t("students.empty")}
            description={t("students.emptyBody")}
            action={
              <Button asChild>
                <Link href="/students/new">
                  <Plus aria-hidden />
                  {t("students.new")}
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>
                    <SortHeader label={t("students.columns.name")} column="name" sort={sort} dir={dir} basePath="/students" params={filters} />
                  </TableHead>
                  <TableHead>
                    <SortHeader label={t("students.columns.level")} column="level" sort={sort} dir={dir} basePath="/students" params={filters} />
                  </TableHead>
                  <TableHead className="hidden md:table-cell">{t("students.columns.contact")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("students.columns.enrollment")}</TableHead>
                  <TableHead>{t("students.columns.status")}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    <SortHeader label={t("students.columns.registered")} column="registered" sort={sort} dir={dir} basePath="/students" params={filters} />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((s) => {
                  const contact = s.phone ?? s.primary_contact_phone ?? s.email ?? s.social_handle;
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">
                        <Link href={`/students/${s.id}`} className="hover:underline" dir="auto">
                          {s.full_name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <LevelBadge level={s.current_level} />
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {contact ? <span dir="ltr">{contact}</span> : "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {s.active_enrollments ? (
                          <span className="flex flex-wrap gap-1">
                            {s.has_individual && <StatusBadge tone="brand">{t("enums.deliveryType.individual")}</StatusBadge>}
                            {s.has_group && <StatusBadge tone="info">{t("enums.deliveryType.group")}</StatusBadge>}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">{t("students.none")}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {s.archived_at ? (
                          <StatusBadge tone="neutral">{t("enums.studentStatus.archived")}</StatusBadge>
                        ) : (
                          s.status && <StatusBadge tone={statusTone[s.status]}>{t(`enums.studentStatus.${s.status}`)}</StatusBadge>
                        )}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                        {formatDate(s.registration_date, locale)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/students" params={{ ...filters }} />
        </>
      )}
    </div>
  );
}
