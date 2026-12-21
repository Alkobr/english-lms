import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { ListToolbar } from "@/components/data/list-toolbar";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { PageHeader } from "@/components/layout/page-header";
import { TabLinks } from "@/components/layout/tab-links";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EnrollmentTable } from "@/features/enrollments/enrollment-table";
import { GroupForm } from "@/features/groups/group-form";
import { AttentionGroup } from "@/features/dashboard/attention-list";
import { CEFR_LEVELS } from "@/lib/enums";

/**
 * Development-only design review page. It renders the real components with SAMPLE data
 * (never stored, never shown in production) so the design can be checked without signing in.
 */
export default async function DesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  const t = await getTranslations();
  const students = [
    { id: "1", name: "Lina Haddad", phone: "0599 555 101", level: "B1", status: "active", enr: 2 },
    { id: "2", name: "يوسف خوري", phone: "0598 555 102", level: "A2", status: "assessed", enr: 0 },
    { id: "3", name: "Rami Saca", phone: "0597 555 103", level: null, status: "prospect", enr: 0 },
    { id: "4", name: "مريم عيسى", phone: "0596 555 104", level: "C1", status: "inactive", enr: 1 },
  ];
  const enrollments = [
    {
      id: "e1", student_id: "1", student_name: "Lina Haddad", student_level: "B1", category_id: "c", category_code: "conv",
      category_name_en: "Conversation", category_name_ar: "محادثة", delivery_type: "group", group_id: "g1", group_code: "GRP-2027-01",
      group_name: "Evening B1", membership_id: "m", status: "active", enrolled_on: "2027-01-03", starts_on: "2027-01-10", ends_on: null,
      learning_plan_id: null, notes: null, archived_at: null, student_archived_at: null, created_at: null, default_duration_minutes: 60,
    },
    {
      id: "e2", student_id: "4", student_name: "مريم عيسى", student_level: "C1", category_id: "c2", category_code: "ielts",
      category_name_en: "IELTS preparation", category_name_ar: "تحضير IELTS", delivery_type: "individual", group_id: null, group_code: null,
      group_name: null, membership_id: null, status: "pending", enrolled_on: "2027-01-05", starts_on: null, ends_on: null,
      learning_plan_id: null, notes: null, archived_at: null, student_archived_at: null, created_at: null, default_duration_minutes: null,
    },
  ] as Parameters<typeof EnrollmentTable>[0]["rows"];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader name="Sample Teacher" email="teacher@example.com" />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-xs text-muted-foreground">Design preview · sample data · development only</p>
          <section className="space-y-6">
            <PageHeader title={t("dashboard.greeting.evening", { name: "Sample" })} description="Monday 21 December 2026" />
            <dl className="grid grid-cols-2 overflow-hidden rounded-lg border bg-card lg:grid-cols-4">
              {[["dashboard.figures.activeStudents", 18], ["dashboard.figures.prospects", 4], ["dashboard.figures.activeEnrollments", 22], ["dashboard.figures.formingGroups", 1]].map(([k, v], i) => (
                <div key={k} className={`p-5 ${i % 2 === 1 ? "border-s" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-s" : ""}`}>
                  <dt className="text-sm text-muted-foreground">{t(k as string)}</dt>
                  <dd className="mt-2 font-display text-4xl leading-none font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="divide-y rounded-lg border bg-card p-5">
              <AttentionGroup
                title={t("dashboard.attention.prospects")}
                hint={t("dashboard.attention.prospectsHint")}
                total={4}
                viewAllHref="#"
                viewAllLabel={t("dashboard.viewAll")}
                rtl
                rows={[
                  { key: "a", href: "#", name: "Rami Saca", meta: "Registered 14 Dec 2026", actionHref: "#", actionLabel: t("dashboard.actions.assess") },
                  { key: "b", href: "#", name: "سلمى ناصر", meta: "Registered 18 Dec 2026", actionHref: "#", actionLabel: t("dashboard.actions.assess") },
                ]}
              />
              <AttentionGroup
                title={t("dashboard.attention.waitingForGroup")}
                hint={t("dashboard.attention.waitingForGroupHint")}
                total={1}
                viewAllHref="#"
                viewAllLabel={t("dashboard.viewAll")}
                rtl
                rows={[{ key: "c", href: "#", name: "Lina Haddad", level: "B1", meta: "Conversation", actionHref: "#", actionLabel: t("dashboard.actions.pickGroup") }]}
              />
            </div>
          </section>
          <section className="space-y-5">
            <PageHeader
              title={t("pages.students.title")}
              description={t("pages.students.description")}
              actions={
                <Button size="sm" asChild>
                  <Link href="#"><Plus aria-hidden />{t("students.new")}</Link>
                </Button>
              }
            />
            <ListToolbar searchLabel={t("students.searchPlaceholder")} filters={[{ param: "status", label: t("students.filters.status"), options: [] }]} />
            <div className="overflow-hidden rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>{t("students.columns.name")}</TableHead>
                    <TableHead>{t("students.columns.level")}</TableHead>
                    <TableHead>{t("students.columns.status")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <span className="font-medium" dir="auto">{s.name}</span>
                        <span className="block text-xs text-muted-foreground tabular-nums" dir="ltr">{s.phone}</span>
                      </TableCell>
                      <TableCell><LevelBadge level={s.level} /></TableCell>
                      <TableCell><StatusBadge tone={statusTone[s.status]}>{t(`enums.studentStatus.${s.status}`)}</StatusBadge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
          <section className="space-y-4">
            <TabLinks label="tabs" basePath="/design-preview" active="enrollments" tabs={[{ key: "enrollments", label: t("courses.tabs.enrollments"), count: 2 }, { key: "groups", label: t("courses.tabs.groups") }]} />
            <EnrollmentTable rows={enrollments} />
            <div className="flex flex-wrap gap-2">{CEFR_LEVELS.map((l) => <LevelBadge key={l} level={l} />)}</div>
            <div className="flex flex-wrap gap-2">
              {(["neutral", "success", "warning", "danger", "info", "brand"] as const).map((tone) => <StatusBadge key={tone} tone={tone}>{tone}</StatusBadge>)}
            </div>
            <div className="flex flex-wrap gap-2"><Button>{t("actions.save")}</Button><Button variant="outline">{t("actions.cancel")}</Button><Button variant="ghost">{t("actions.edit")}</Button></div>
          </section>
          <EmptyState title={t("groups.empty")} description={t("groups.emptyBody")} />
          <section className="max-w-3xl">
            <GroupForm group={{ id: null, code: "", name: "", category_id: null, cefr_level: null, objectives: null, status: "forming", created_on: null, notes: null }} categoryOptions={[{ value: "c", label: "Conversation" }]} />
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
