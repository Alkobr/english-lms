import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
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
import { StudentForm } from "@/features/students/student-form";
import { AttentionGroup } from "@/features/dashboard/attention-list";
import { AssessmentTable } from "@/features/assessments/assessment-table";
import { LevelDistribution } from "@/components/data/level-distribution";
import { LevelTrack } from "@/components/data/level-track";
import { StatCard, StatGrid } from "@/components/data/stat-card";
import { Panel, PanelHeader } from "@/components/layout/panel";
import { PlannedSection } from "@/components/layout/planned-section";
import { CEFR_LEVELS } from "@/lib/enums";
import { MonthGrid, TimeGrid } from "@/features/sessions/calendar-views";
import { SessionForm } from "@/features/sessions/session-form";
import { SessionList } from "@/features/sessions/session-list";
import { AttendanceForm } from "@/features/sessions/session-controls";
import { BillingMonths } from "@/features/finance/billing-months";
import type { Locale } from "@/i18n/config";
import { businessToday } from "@/lib/dates";
import { addDays, weekDays } from "@/lib/schedule";
import type { SessionRow } from "@/server/queries/sessions";

/**
 * Development-only design review page. It renders the real components with SAMPLE data
 * (never stored, never shown in production) so the design can be checked without signing in.
 */
export default async function DesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const today = businessToday();
  const at = (dayOffset: number, hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(Date.parse(`${addDays(today, dayOffset)}T00:00:00Z`) + ((h - 2) * 60 + m) * 60_000).toISOString();
  };
  const sample = (id: string, d: number, from: string, mins: number, extra: Partial<SessionRow>): SessionRow =>
    ({
      id, starts_at: at(d, from), ends_at: new Date(Date.parse(at(d, from)) + mins * 60_000).toISOString(), status: "scheduled",
      session_type: "lesson", category_name_en: "Conversation", category_name_ar: "محادثة", participant_count: 1, attended_count: 0, ...extra,
    }) as SessionRow;
  const sampleSessions = [
    sample("a", 0, "16:00", 60, { student_name: "Lina Haddad", enrollment_id: "e" }),
    sample("b", 0, "16:30", 45, { student_name: "يوسف خوري", enrollment_id: "e" }),
    sample("c", 1, "18:00", 90, { group_id: "g", group_code: "G-A2", group_name: "مجموعة المساء", group_level: "A2" }),
    sample("d", 2, "12:00", 30, { session_type: "assessment", student_name: "Rami Saca", student_id: "3" }),
    sample("e", 3, "10:00", 60, { student_name: "مريم عيسى", status: "cancelled" }),
  ];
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
      <AppSidebar account={{ name: "Sample Teacher", email: "teacher@example.com", role: "owner" }} />
      <SidebarInset>
        <AppHeader />
        <main className="w-full max-w-[1440px] flex-1 space-y-10 px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-8">
          <p className="text-xs text-muted-foreground">Design preview · sample data · development only</p>
          <section className="space-y-6">
            <PageHeader title={t("dashboard.greeting.evening", { name: "Sample" })} description="Monday 21 December 2026" />
            <StatGrid>
              <StatCard label={t("dashboard.figures.totalStudents")} value={26} context={t("dashboard.figures.totalContext", { n: 18 })} href="#" />
              <StatCard label={t("dashboard.figures.newThisMonth")} value={5} context={t("dashboard.figures.newContext", { n: 4 })} href="#" />
              <StatCard label={t("dashboard.figures.activeEnrollments")} value={22} href="#" />
              <StatCard label={t("dashboard.figures.activeGroups")} value={3} context={t("dashboard.figures.groupsContext", { n: 1 })} href="#" />
              <StatCard label={t("dashboard.figures.upcomingSessions")} value={0} context={t("dashboard.figures.sessionsContext")} href="#" />
              <StatCard label={t("dashboard.figures.paymentsDue")} value={2} context={t("dashboard.figures.paymentsContext")} href="#" tone="attention" />
            </StatGrid>
            <div className="grid gap-6 lg:grid-cols-2">
              <Panel flush>
                <PanelHeader title={t("dashboard.levelsTitle")} description={t("dashboard.levelsDescription")} />
                <div className="p-5">
                  <LevelDistribution counts={{ A1: 3, A2: 6, B1: 8, B2: 4, C1: 2 }} unassessed={3} />
                </div>
              </Panel>
              <Panel className="space-y-3">
                <LevelTrack current="B1" target="C1" label={t("plans.journey")} />
                <LevelTrack current="A2" label={t("plans.journey")} />
              </Panel>
            </div>
            <EmptyState compact title={t("dashboard.upcoming.empty")} description={t("dashboard.upcoming.emptyBody")} />
            <AssessmentTable
              detailed
              rows={[
                { id: "a1", student_id: "1", student_name: "Lina Haddad", assessed_on: "2026-12-18", kind: "follow_up", cefr_level: "B1", target_cefr_level: "B2", previous_level: "A2", weaknesses: "Past tenses in speaking; long reading texts" },
                { id: "a2", student_id: "2", student_name: "يوسف خوري", assessed_on: "2026-12-10", kind: "initial", cefr_level: "A2", target_cefr_level: "B1", previous_level: null, weaknesses: "المفردات والاستماع" },
              ]}
            />
            <PlannedSection phase={5} module="payments" />
            <Panel className="divide-y">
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
            </Panel>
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
            <ListToolbar searchLabel={t("students.searchPlaceholder")} filters={[{ param: "status", label: t("students.filters.status"), options: [] }]} dateRange={{ from: "from", to: "to" }} resultCount={4} />
            <div className="overflow-hidden rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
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
          <section className="max-w-4xl" id="student-form">
            <StudentForm />
          </section>
          <section className="space-y-4" id="sessions">
            <TimeGrid days={weekDays(today, locale)} sessions={sampleSessions} />
            <MonthGrid anchor={today} sessions={sampleSessions} />
            <SessionList sessions={sampleSessions} />
            <AttendanceForm sessionId="s" disabled={false} rows={[{ id: "p1", student_id: "1", student_name: "Lina Haddad", attendance: "present", attendance_note: null }, { id: "p2", student_id: "2", student_name: "يوسف خوري", attendance: "pending", attendance_note: null }]} />
          </section>
          <section className="max-w-5xl" id="session-form">
            <SessionForm targetOptions={[{ value: "e:1", label: "Lina Haddad", hint: "Conversation", group: "Individual" }, { value: "g:1", label: "G-A2 · Evening", group: "Groups" }]} studentOptions={[]} defaults={{ date: today }} defaultDuration={60} cancelHref="/design-preview" />
          </section>
          <section className="max-w-5xl space-y-4" id="finance">
            <StatGrid className="md:grid-cols-4 xl:grid-cols-4">
              <StatCard label="Charged" value="₪900" />
              <StatCard label="Paid" value="₪550" />
              <StatCard label="Still owed" value="₪350" tone="attention" />
              <StatCard label="Overdue months" value={1} context="₪200" tone="attention" />
            </StatGrid>
            <BillingMonths
              methods={[{ value: "m1", label: "Cash" }]}
              months={[
                { billing_period_id: "b3", subscription_id: "s", enrollment_id: "e", student_id: "1", student_name: "Lina Haddad", period_start: addDays(today, 5), period_end: addDays(today, 34), due_date: addDays(today, 5), currency: "ILS", total_due_minor: 35000, paid_minor: 0, remaining_minor: 35000, status: "pending", waived: false, waive_reason: null, notes: null, category_name_en: "Conversation", category_name_ar: "محادثة", adjustment_count: 0 },
                { billing_period_id: "b2", subscription_id: "s", enrollment_id: "e", student_id: "1", student_name: "Lina Haddad", period_start: addDays(today, -25), period_end: addDays(today, 4), due_date: addDays(today, -25), currency: "ILS", total_due_minor: 25000, paid_minor: 5000, remaining_minor: 20000, status: "overdue", waived: false, waive_reason: null, notes: null, category_name_en: "Conversation", category_name_ar: "محادثة", adjustment_count: 1 },
                { billing_period_id: "b1", subscription_id: "s", enrollment_id: "e", student_id: "1", student_name: "Lina Haddad", period_start: addDays(today, -55), period_end: addDays(today, -26), due_date: addDays(today, -55), currency: "ILS", total_due_minor: 30000, paid_minor: 30000, remaining_minor: 0, status: "paid", waived: false, waive_reason: null, notes: null, category_name_en: "Conversation", category_name_ar: "محادثة", adjustment_count: 0 },
              ]}
              adjustments={[{ id: "a1", billing_period_id: "b2", amount_minor: -5000, reason: "Sibling discount", voided_at: null, void_reason: null }]}
              payments={[
                { id: "p1", billing_period_id: "b2", enrollment_id: "e", student_id: "1", student_name: "Lina Haddad", amount_minor: 5000, currency: "ILS", paid_on: addDays(today, -20), payment_method_id: "m1", method_name_en: "Cash", method_name_ar: "نقدًا", reference: null, notes: null, voided_at: null, void_reason: null, created_at: null, period_start: null, period_end: null, category_name_en: null, category_name_ar: null },
                { id: "p0", billing_period_id: "b1", enrollment_id: "e", student_id: "1", student_name: "Lina Haddad", amount_minor: 30000, currency: "ILS", paid_on: addDays(today, -54), payment_method_id: "m1", method_name_en: "Bank transfer", method_name_ar: "تحويل بنكي", reference: "TR-2231", notes: null, voided_at: null, void_reason: null, created_at: null, period_start: null, period_end: null, category_name_en: null, category_name_ar: null },
                { id: "p9", billing_period_id: "b1", enrollment_id: "e", student_id: "1", student_name: "Lina Haddad", amount_minor: 30000, currency: "ILS", paid_on: addDays(today, -54), payment_method_id: "m1", method_name_en: "Cash", method_name_ar: "نقدًا", reference: null, notes: null, voided_at: "x", void_reason: "Entered twice", created_at: null, period_start: null, period_end: null, category_name_en: null, category_name_ar: null },
              ]}
            />
          </section>
          <section className="max-w-3xl">
            <GroupForm group={{ id: null, code: "", name: "", category_id: null, cefr_level: null, objectives: null, status: "forming", created_on: null, notes: null }} categoryOptions={[{ value: "c", label: "Conversation" }]} />
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
