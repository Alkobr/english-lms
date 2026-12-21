import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { PlanForm } from "@/features/plans/plan-form";
import { planFormOptions } from "@/features/plans/plan-options";
import { requireStaff } from "@/server/auth/session";
import { getPlan } from "@/server/queries/plans";

export default async function EditPlanPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const p = await getPlan(id);
  if (!p) notFound();
  const t = await getTranslations("plans");
  const opts = await planFormOptions(p.student_id, p.recommended_category_id);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("edit")} description={p.students?.full_name ?? undefined} />
      <PlanForm
        studentId={p.student_id}
        plan={{
          id: p.id,
          assessment_id: p.assessment_id,
          current_cefr_level: p.current_cefr_level,
          target_cefr_level: p.target_cefr_level,
          objectives: p.objectives,
          focus_skills: p.focus_skills,
          weaknesses: p.weaknesses,
          recommended_category_id: p.recommended_category_id,
          estimated_weeks: p.estimated_weeks,
          estimated_sessions: p.estimated_sessions,
          sessions_per_week: p.sessions_per_week,
          status: p.status,
          notes: p.notes,
        }}
        assessmentOptions={opts.assessmentOptions}
        categoryOptions={opts.categoryOptions}
        separator={opts.separator}
      />
    </div>
  );
}
