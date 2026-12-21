import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Pencil, Plus, UserRound } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { LevelTrack } from "@/components/data/level-track";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EnrollmentTable } from "@/features/enrollments/enrollment-table";
import { PlanStatusSelect } from "@/features/plans/plan-status-select";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { getPlan, planEnrollments } from "@/server/queries/plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.learningPlans");
  return { title: t("title") };
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const [p, enrollments] = await Promise.all([getPlan(id), planEnrollments(id)]);
  if (!p) notFound();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const dash = <span className="text-muted-foreground">—</span>;

  const facts: [string, React.ReactNode][] = [
    [
      t("plans.fields.basedOn"),
      p.assessments ? (
        <Link href={`/assessments/${p.assessments.id}`} className="text-primary hover:underline">
          {formatDate(p.assessments.assessed_on, locale)} · {p.assessments.cefr_level}
        </Link>
      ) : (
        t("plans.noAssessment")
      ),
    ],
    [t("plans.fields.category"), p.course_categories ? localizedName(p.course_categories, locale) : dash],
    [t("plans.fields.estimatedWeeks"), p.estimated_weeks ?? dash],
    [t("plans.fields.estimatedSessions"), p.estimated_sessions ?? dash],
    [t("plans.fields.sessionsPerWeek"), p.sessions_per_week ?? dash],
    [t("plans.columns.created"), formatDate(p.created_at.slice(0, 10), locale)],
  ];
  const texts: [string, string | null][] = [
    [t("plans.fields.objectives"), p.objectives],
    [t("plans.fields.weaknesses"), p.weaknesses],
    [t("plans.fields.notes"), p.notes],
  ];

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title={p.students?.full_name ?? t("pages.learningPlans.title")}
        description={t("plans.detailSubtitle")}
        actions={
          <>
            <PlanStatusSelect planId={p.id} status={p.status} />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/students/${p.student_id}?tab=plans`}>
                <UserRound aria-hidden />
                {t("plans.studentProfile")}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/learning-plans/${p.id}/edit`}>
                <Pencil aria-hidden />
                {t("actions.edit")}
              </Link>
            </Button>
          </>
        }
      />
      <section className="space-y-4 rounded-lg border bg-card p-5" aria-labelledby="journey-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="journey-heading" className="panel-title text-[15px] leading-[22px] font-semibold">
            {t("plans.journey")}
          </h2>
          <p className="text-[13px] text-muted-foreground">
            {t("plans.fields.currentLevel")}: <span dir="ltr" className="font-medium text-foreground">{p.current_cefr_level ?? "—"}</span>
            <span className="mx-2 text-border">|</span>
            {t("plans.fields.targetLevel")}: <span dir="ltr" className="font-medium text-foreground">{p.target_cefr_level ?? "—"}</span>
          </p>
        </div>
        <LevelTrack current={p.current_cefr_level} target={p.target_cefr_level} label={t("plans.journey")} className="max-w-xl" />
        {p.focus_skills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <p className="text-[13px] text-muted-foreground">{t("plans.fields.focusSkills")}</p>
            <ul className="flex flex-wrap gap-1.5">
              {p.focus_skills.map((s) => (
                <li key={s} className="rounded-sm bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground" dir="auto">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <dl className="grid gap-x-6 gap-y-4 rounded-lg border bg-card p-5 text-sm sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 tabular-nums">{value}</dd>
          </div>
        ))}
        <p className="text-xs text-muted-foreground sm:col-span-3">{t("plans.estimatesNote")}</p>
      </dl>
      <div className="grid gap-4 sm:grid-cols-3">
        {texts.map(([label, value]) => (
          <section key={label} className="rounded-lg border bg-card p-5">
            <h2 className="panel-title text-[15px] leading-[22px] font-semibold">{label}</h2>
            <p className="mt-2 text-sm whitespace-pre-line text-foreground/90" dir="auto">{value || dash}</p>
          </section>
        ))}
      </div>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[22px] leading-7 font-semibold">{t("plans.linkedEnrollments")}</h2>
          <Button size="sm" variant="outline" asChild>
            <Link href={`/students/${p.student_id}/enrollments/new?plan=${p.id}`}>
              <Plus aria-hidden />
              {t("enrollments.new")}
            </Link>
          </Button>
        </div>
        {enrollments.length === 0 ? (
          <EmptyState title={t("plans.noLinkedEnrollments")} />
        ) : (
          <EnrollmentTable rows={enrollments} showStudent={false} />
        )}
      </section>
    </div>
  );
}
