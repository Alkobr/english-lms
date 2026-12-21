import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { LevelBadge } from "@/components/data/status-badge";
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
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title={t("pages.learningPlans.title")}
        description={p.students?.full_name ?? undefined}
        actions={
          <>
            <PlanStatusSelect planId={p.id} status={p.status} />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/learning-plans/${p.id}/edit`}>
                <Pencil aria-hidden />
                {t("actions.edit")}
              </Link>
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-6 rounded-lg border bg-card p-5 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">{t("plans.fields.currentLevel")}</p>
          <p className="mt-1"><LevelBadge level={p.current_cefr_level} /></p>
        </div>
        <span aria-hidden className="text-muted-foreground rtl:rotate-180">→</span>
        <div>
          <p className="text-xs text-muted-foreground">{t("plans.fields.targetLevel")}</p>
          <p className="mt-1"><LevelBadge level={p.target_cefr_level} /></p>
        </div>
        {p.focus_skills.length > 0 && (
          <div>
            <p className="text-xs text-muted-foreground">{t("plans.fields.focusSkills")}</p>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {p.focus_skills.map((s) => (
                <li key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs" dir="auto">{s}</li>
              ))}
            </ul>
          </div>
        )}
        <Link href={`/students/${p.student_id}?tab=plans`} className="ms-auto text-primary underline-offset-4 hover:underline" dir="auto">
          {p.students?.full_name}
        </Link>
      </div>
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
            <h2 className="text-sm font-semibold">{label}</h2>
            <p className="mt-2 text-sm whitespace-pre-line text-foreground/90" dir="auto">{value || dash}</p>
          </section>
        ))}
      </div>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl leading-tight font-semibold">{t("plans.linkedEnrollments")}</h2>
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
