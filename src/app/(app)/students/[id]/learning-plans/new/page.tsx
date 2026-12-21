import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { PlanForm, type PlanValues } from "@/features/plans/plan-form";
import { planFormOptions } from "@/features/plans/plan-options";
import { requireStaff } from "@/server/auth/session";
import { str, type SearchParams } from "@/server/queries/common";
import { getStudent } from "@/server/queries/students";

export default async function NewPlanPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const student = await getStudent(id);
  if (!student) notFound();
  const t = await getTranslations("plans");
  const opts = await planFormOptions(id);

  // Prefill from the chosen assessment (W1 step 4). Mohammed can change everything before saving.
  const from = opts.assessments.find((a) => a.id === str(sp.assessment));
  const plan: PlanValues = {
    id: null,
    assessment_id: from?.id ?? null,
    current_cefr_level: from?.cefr_level ?? null,
    target_cefr_level: from?.target_cefr_level ?? null,
    objectives: from?.goals ?? null,
    focus_skills: [],
    weaknesses: from?.weaknesses ?? null,
    recommended_category_id: null,
    estimated_weeks: null,
    estimated_sessions: null,
    sessions_per_week: null,
    status: "active",
    notes: null,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("new")} description={student.full_name} />
      <PlanForm
        studentId={id}
        plan={plan}
        assessmentOptions={opts.assessmentOptions}
        categoryOptions={opts.categoryOptions}
        separator={opts.separator}
      />
    </div>
  );
}
