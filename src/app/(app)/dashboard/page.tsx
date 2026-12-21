import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { AttentionGroup, type AttentionRow } from "@/features/dashboard/attention-list";
import { directionOf, type Locale } from "@/i18n/config";
import { businessToday, formatDate, partOfDay } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { dashboardData } from "@/server/queries/dashboard";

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

  const figures = [
    { label: t("dashboard.figures.activeStudents"), value: d.counts.activeStudents, href: "/students?status=active" },
    { label: t("dashboard.figures.prospects"), value: d.counts.prospects, href: "/students?status=prospect" },
    { label: t("dashboard.figures.activeEnrollments"), value: d.counts.activeEnrollments, href: "/courses?status=active" },
    { label: t("dashboard.figures.formingGroups"), value: d.counts.formingGroups, href: "/courses?tab=groups&status=forming" },
  ];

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

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(`dashboard.greeting.${partOfDay()}`, { name: firstName })}
        description={formatDate(businessToday(), locale, "long")}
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

      <dl className="grid grid-cols-2 overflow-hidden rounded-lg border bg-card lg:grid-cols-4">
        {figures.map((f, i) => (
          <Link
            key={f.label}
            href={f.href}
            className={`group block p-5 transition-colors hover:bg-accent/40 ${i % 2 === 1 ? "border-s" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-s" : ""}`}
          >
            <dt className="text-sm text-muted-foreground group-hover:text-accent-foreground">{f.label}</dt>
            <dd className="mt-2 font-display text-4xl leading-none font-semibold tabular-nums">{f.value}</dd>
          </Link>
        ))}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="attention" className="space-y-4">
          <h2 id="attention" className="text-xl leading-tight font-semibold">{t("dashboard.attention.title")}</h2>
          {groups.length === 0 ? (
            <div className="rounded-lg border border-dashed border-input bg-card/60 px-5 py-8">
              <p className="font-display text-xl font-semibold">{t("dashboard.allClear")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.allClearBody")}</p>
            </div>
          ) : (
            <div className="divide-y rounded-lg border bg-card p-5">
              {groups.map((g) => (
                <AttentionGroup key={g.key} title={g.title} hint={g.hint} total={g.total} rows={g.rows} viewAllHref={g.viewAllHref} viewAllLabel={t("dashboard.viewAll")} rtl={rtl} />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-8">
          <section aria-labelledby="recent" className="space-y-4">
            <h2 id="recent" className="text-xl leading-tight font-semibold">{t("dashboard.recent")}</h2>
            {d.recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("dashboard.noStudents")}</p>
            ) : (
              <ul className="divide-y rounded-lg border bg-card">
                {d.recent.map((s) => (
                  <li key={s.id}>
                    <Link href={`/students/${s.id}`} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-accent/40">
                      <span className="min-w-0 truncate font-medium" dir="auto">{s.full_name}</span>
                      <LevelBadge level={s.current_level} />
                      {s.status && (
                        <StatusBadge tone={statusTone[s.status] ?? "neutral"} className="ms-auto">
                          {t(`enums.studentStatus.${s.status}`)}
                        </StatusBadge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="space-y-2 rounded-lg border border-dashed border-input p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">{t("dashboard.comingTitle")}</p>
            <p>{t("dashboard.comingBody")}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
