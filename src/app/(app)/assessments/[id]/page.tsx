import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Archive, BookOpenCheck, Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/data/confirm-button";
import { LevelBadge } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { setAssessmentArchived } from "@/features/assessments/actions";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { requireStaff } from "@/server/auth/session";
import { getAssessment } from "@/server/queries/assessments";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.assessments");
  return { title: t("title") };
}

export default async function AssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const a = await getAssessment(id);
  if (!a) notFound();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;

  const sections: [string, string | null][] = [
    [t("assessments.fields.strengths"), a.strengths],
    [t("assessments.fields.weaknesses"), a.weaknesses],
    [t("assessments.fields.improvementAreas"), a.improvement_areas],
    [t("assessments.fields.goals"), a.goals],
    [t("assessments.fields.recommendations"), a.recommendations],
    [t("assessments.fields.notes"), a.notes],
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title={`${t("pages.assessments.title")} · ${formatDate(a.assessed_on, locale)}`}
        description={a.students?.full_name ?? undefined}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/students/${a.student_id}/learning-plans/new?assessment=${a.id}`}>
                <BookOpenCheck aria-hidden />
                {t("assessments.createPlan")}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/assessments/${a.id}/edit`}>
                <Pencil aria-hidden />
                {t("actions.edit")}
              </Link>
            </Button>
            {!a.archived_at && (
              <ConfirmButton
                label={t("actions.archive")}
                icon={<Archive aria-hidden />}
                title={t("assessments.archiveTitle")}
                description={t("assessments.archiveBody")}
                confirmLabel={t("actions.archive")}
                action={setAssessmentArchived.bind(null, a.id, true)}
                successMessage={t("toast.archived")}
                redirectTo={`/students/${a.student_id}?tab=assessments`}
              />
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-6 rounded-lg border bg-card p-5 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">{t("assessments.fields.cefrLevel")}</p>
          <p className="mt-1 flex items-center gap-2">
            <LevelBadge level={a.cefr_level} />
            <span>{t(`enums.cefr.${a.cefr_level}`)}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("assessments.fields.targetLevel")}</p>
          <p className="mt-1 flex items-center gap-2">
            <LevelBadge level={a.target_cefr_level} />
            {a.target_cefr_level && <span>{t(`enums.cefr.${a.target_cefr_level}`)}</span>}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("assessments.fields.kind")}</p>
          <p className="mt-1">{t(`enums.assessmentKind.${a.kind}`)}</p>
        </div>
        <Link href={`/students/${a.student_id}?tab=assessments`} className="ms-auto text-primary underline-offset-4 hover:underline" dir="auto">
          {a.students?.full_name}
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map(([label, value]) => (
          <section key={label} className="rounded-lg border bg-card p-5">
            <h2 className="panel-title text-[15px] leading-[22px] font-semibold">{label}</h2>
            <p className="mt-2 text-sm whitespace-pre-line text-foreground/90" dir="auto">
              {value || <span className="text-muted-foreground">—</span>}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
