import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { LevelDistribution } from "@/components/data/level-distribution";
import { StatCard, StatGrid } from "@/components/data/stat-card";
import { LevelBadge, StatusBadge } from "@/components/data/status-badge";
import { Panel, PanelHeader, Section } from "@/components/layout/panel";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { AttentionGroup, type AttentionRow } from "@/features/dashboard/attention-list";
import { directionOf, type Locale } from "@/i18n/config";
import { businessToday, formatDate, formatSessionTime, partOfDay } from "@/lib/dates";
import { formatMinor } from "@/lib/money";
import { localizedName } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { dashboardData, type ActivityItem } from "@/server/queries/dashboard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.dashboard");
  return { title: t("title") };
}

export default async function DashboardPage() {
  const staff = await requireStaff();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const rtl = directionOf(locale) === "rtl";
  const d = await dashboardData();
  const firstName = staff.fullName.split(" ")[0];
  const cat = (r: { category_name_en: string | null; category_name_ar: string | null }) =>
    localizedName({ name_en: r.category_name_en, name_ar: r.category_name_ar }, locale);

  const c = d.counts;

  const a = d.attention;
  const groups: { key: string; title: string; hint: string; total: number; rows: AttentionRow[]; viewAllHref: string }[] = [
    {
      key: "prospects",
      title: t("dashboard.attention.prospects"),
      hint: t("dashboard.attention.prospectsHint"),
      total: a.prospects.total,
      viewAllHref: "/students?status=prospect",
      rows: a.prospects.rows.map((s) => ({
        key: s.id!,
        href: `/students/${s.id}`,
        name: s.full_name ?? "",
        meta: s.registration_date ? t("dashboard.registered", { date: formatDate(s.registration_date, locale) }) : undefined,
        actionHref: `/students/${s.id}/assessments/new`,
        actionLabel: t("dashboard.actions.assess"),
      })),
    },
    {
      key: "assessed",
      title: t("dashboard.attention.assessed"),
      hint: t("dashboard.attention.assessedHint"),
      total: a.assessedNoEnrollment.total,
      viewAllHref: "/students?status=assessed",
      rows: a.assessedNoEnrollment.rows.map((s) => ({
        key: s.id!,
        href: `/students/${s.id}`,
        name: s.full_name ?? "",
        level: s.current_level,
        actionHref: `/students/${s.id}/enrollments/new`,
        actionLabel: t("dashboard.actions.enroll"),
      })),
    },
    {
      key: "waiting",
      title: t("dashboard.attention.waitingForGroup"),
      hint: t("dashboard.attention.waitingForGroupHint"),
      total: a.waitingForGroup.total,
      viewAllHref: "/courses?type=group",
      rows: a.waitingForGroup.rows.map((e) => ({
        key: e.id!,
        href: `/students/${e.student_id}?tab=enrollments`,
        name: e.student_name ?? "",
        level: e.student_level,
        meta: cat(e),
        actionHref: "/courses?tab=groups",
        actionLabel: t("dashboard.actions.pickGroup"),
      })),
    },
    {
      key: "pending",
      title: t("dashboard.attention.pendingEnrollments"),
      hint: t("dashboard.attention.pendingEnrollmentsHint"),
      total: a.pendingEnrollments.total,
      viewAllHref: "/courses?status=pending",
      rows: a.pendingEnrollments.rows.map((e) => ({
        key: e.id!,
        href: `/students/${e.student_id}?tab=enrollments`,
        name: e.student_name ?? "",
        level: e.student_level,
        meta: cat(e),
        actionHref: `/courses/enrollments/${e.id}/edit`,
        actionLabel: t("dashboard.actions.review"),
      })),
    },
    {
      key: "forming",
      title: t("dashboard.attention.formingGroups"),
      hint: t("dashboard.attention.formingGroupsHint"),
      total: a.formingGroups.total,
      viewAllHref: "/courses?tab=groups&status=forming",
      rows: a.formingGroups.rows.map((g) => ({
        key: g.id!,
        href: `/courses/groups/${g.id}`,
        name: `${g.code} · ${g.name}`,
        level: g.cefr_level,
        meta: t("dashboard.members", { n: g.current_members ?? 0 }),
        actionHref: `/courses/groups/${g.id}`,
        actionLabel: t("dashboard.actions.addMembers"),
      })),
    },
  ].filter((g) => g.total > 0);

  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const more = (href: string, label: string) => (
    <Link href={href} className="inline-flex items-center gap-1 rounded-md text-[13px] font-medium text-primary hover:underline">
      {label}
      <Arrow className="size-3.5" aria-hidden />
    </Link>
  );
  const activityText = (a: ActivityItem) => {
    switch (a.kind) {
      case "student":
        return t("dashboard.activity.student");
      case "assessment":
        return t("dashboard.activity.assessment", { level: a.level ?? "—" });
      case "plan":
        return a.level ? t("dashboard.activity.plan", { level: a.level }) : t("dashboard.activity.planNoLevel");
      case "payment":
        return t("dashboard.activity.payment", { amount: formatMinor(a.amountMinor ?? 0, locale, a.currency) });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(`dashboard.greeting.${partOfDay()}`, { name: firstName })}
        description={t("dashboard.subtitle", { date: formatDate(businessToday(), locale, "long"), active: c.activeStudents })}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/courses/groups/new">{t("groups.new")}</Link>
            </Button>
            <Button asChild>
              <Link href="/students/new">
                <Plus aria-hidden />
                {t("students.new")}
              </Link>
            </Button>
          </>
        }
      />

      <StatGrid>
        <StatCard label={t("dashboard.figures.totalStudents")} value={c.totalStudents} context={t("dashboard.figures.totalContext", { n: c.activeStudents })} href="/students" />
        <StatCard label={t("dashboard.figures.newThisMonth")} value={c.newThisMonth} context={t("dashboard.figures.newContext", { n: c.prospects })} href="/students?sort=registered&dir=desc" />
        <StatCard label={t("dashboard.figures.activeEnrollments")} value={c.activeEnrollments} href="/courses?status=active" />
        <StatCard label={t("dashboard.figures.activeGroups")} value={c.activeGroups} context={t("dashboard.figures.groupsContext", { n: c.formingGroups })} href="/courses?tab=groups&status=active" />
        <StatCard label={t("dashboard.figures.upcomingSessions")} value={c.upcomingSessions} context={t("dashboard.figures.sessionsContext")} href="/sessions" />
        <StatCard label={t("dashboard.figures.paymentsDue")} value={c.paymentsDue} context={t("dashboard.figures.paymentsContext")} href="/payments" tone="attention" />
      </StatGrid>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-8">
          <Section id="upcoming" title={t("dashboard.upcoming.title")} description={t("dashboard.upcoming.description")} actions={more("/sessions", t("dashboard.upcoming.viewAll"))}>
            {d.upcoming.length === 0 ? (
              <EmptyState compact title={t("dashboard.upcoming.empty")} description={t("dashboard.upcoming.emptyBody")} />
            ) : (
              <Panel flush>
                <ul className="divide-y">
                  {d.upcoming.map((s) => {
                    const start = formatSessionTime(s.startsAt, locale);
                    const end = formatSessionTime(s.endsAt, locale);
                    const who = s.groupLabel ?? s.studentName ?? s.title ?? "";
                    const href = s.groupId ? `/courses/groups/${s.groupId}` : s.studentId ? `/students/${s.studentId}` : "/sessions";
                    return (
                      <li key={s.id} className="flex items-center gap-4 px-5 py-3.5">
                        <div className="w-28 shrink-0 tabular-nums">
                          <p className="text-[13px] text-muted-foreground">{start.day}</p>
                          <p className="text-sm font-medium" dir="ltr">
                            {start.time}–{end.time}
                          </p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link href={href} className="block truncate text-sm font-medium hover:underline" dir="auto">
                            {who}
                          </Link>
                          <p className="text-[13px] text-muted-foreground">
                            {t(`dashboard.upcoming.type.${s.type}`)}{t("dashboard.upcoming.comma")}{s.groupId ? t("dashboard.upcoming.group") : t("dashboard.upcoming.individual")}
                          </p>
                        </div>
                        {s.groupLevel && <LevelBadge level={s.groupLevel} />}
                      </li>
                    );
                  })}
                </ul>
                {c.upcomingSessions > d.upcoming.length && (
                  <p className="border-t px-5 py-3 text-[13px] text-muted-foreground">
                    {t("dashboard.upcoming.more", { n: c.upcomingSessions - d.upcoming.length })}
                  </p>
                )}
              </Panel>
            )}
          </Section>

          <Section id="attention" title={t("dashboard.attention.title")}>
            {groups.length === 0 ? (
              <EmptyState compact title={t("dashboard.allClear")} description={t("dashboard.allClearBody")} />
            ) : (
              <Panel className="divide-y">
                {groups.map((g) => (
                  <AttentionGroup key={g.key} title={g.title} hint={g.hint} total={g.total} rows={g.rows} viewAllHref={g.viewAllHref} viewAllLabel={t("dashboard.viewAll")} rtl={rtl} />
                ))}
              </Panel>
            )}
          </Section>
        </div>

        <aside className="min-w-0 space-y-6">
          <Panel flush>
            <PanelHeader title={t("dashboard.money.title")} description={t("dashboard.money.description")} action={c.paymentsDue > 0 ? more("/payments", t("dashboard.money.viewAll")) : undefined} />
            {d.paymentsDue.length === 0 ? (
              <div className="px-5 py-4">
                <p className="text-sm font-medium">{t("dashboard.money.empty")}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{t("dashboard.money.emptyBody")}</p>
              </div>
            ) : (
              <ul className="divide-y">
                {d.paymentsDue.map((p) => (
                  <li key={p.key} className="flex items-center gap-3 px-5 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <Link href={`/students/${p.studentId}`} className="block truncate font-medium hover:underline" dir="auto">
                        {p.studentName}
                      </Link>
                      <p className="text-[13px] text-muted-foreground tabular-nums">{t("dashboard.money.dueOn", { date: formatDate(p.dueDate, locale) })}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="font-medium tabular-nums">{formatMinor(p.remainingMinor, locale, p.currency)}</span>
                      <StatusBadge tone={p.overdue ? "danger" : "warning"}>{p.overdue ? t("dashboard.money.overdue") : t("dashboard.money.dueToday")}</StatusBadge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel flush>
            <PanelHeader title={t("dashboard.levelsTitle")} description={t("dashboard.levelsDescription")} />
            <div className="p-5">
              <LevelDistribution counts={d.levels.counts} unassessed={d.levels.unassessed} />
            </div>
          </Panel>

          <Panel flush>
            <PanelHeader title={t("dashboard.activity.title")} />
            {d.activity.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted-foreground">{t("dashboard.activity.empty")}</p>
            ) : (
              <ol className="divide-y">
                {d.activity.map((a) => (
                  <li key={a.key} className="flex items-start gap-3 px-5 py-3 text-sm">
                    <span aria-hidden className={`mt-[7px] size-1.5 shrink-0 rounded-full ${a.kind === "payment" ? "bg-success" : a.kind === "student" ? "bg-marker" : "bg-primary"}`} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/students/${a.studentId}`} className="block truncate font-medium hover:underline" dir="auto">
                        {a.studentName}
                      </Link>
                      <p className="text-[13px] text-muted-foreground">{activityText(a)}</p>
                    </div>
                    <time dateTime={a.at} className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                      {formatSessionTime(a.at, locale).day}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
