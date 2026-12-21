"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FormActions } from "@/components/forms/form-actions";
import { FormSection, SelectField, TextareaField, TextField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { CEFR_LEVELS, PLAN_STATUSES, type CefrLevel } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { savePlan } from "./actions";
import { planSchema } from "./schemas";

export type PlanValues = {
  id: string | null;
  assessment_id: string | null;
  current_cefr_level: CefrLevel | null;
  target_cefr_level: CefrLevel | null;
  objectives: string | null;
  focus_skills: string[];
  weaknesses: string | null;
  recommended_category_id: string | null;
  estimated_weeks: number | null;
  estimated_sessions: number | null;
  sessions_per_week: number | null;
  status: (typeof PLAN_STATUSES)[number];
  notes: string | null;
};

export function PlanForm({
  studentId,
  plan,
  assessmentOptions,
  categoryOptions,
  separator,
}: {
  studentId: string;
  plan: PlanValues;
  assessmentOptions: Option[];
  categoryOptions: Option[];
  separator: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: planSchema,
    defaultValues: {
      ...plan,
      student_id: studentId,
      objectives: plan.objectives ?? "",
      focus_skills: plan.focus_skills.join(separator),
      weaknesses: plan.weaknesses ?? "",
      estimated_weeks: plan.estimated_weeks ?? "",
      estimated_sessions: plan.estimated_sessions ?? "",
      sessions_per_week: plan.sessions_per_week ?? "",
      notes: plan.notes ?? "",
    },
    action: savePlan,
    successMessage: t("toast.saved"),
    onSuccess: (data) => {
      router.push(`/learning-plans/${(data as { id: string }).id}`);
      router.refresh();
    },
  });
  const levels = CEFR_LEVELS.map((l) => ({ value: l, label: t(`enums.cefr.${l}`) }));

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSection title={t("plans.sections.levels")}>
        <SelectField
          control={form.control}
          name="assessment_id"
          label={t("plans.fields.basedOn")}
          options={assessmentOptions}
          allowEmpty
          emptyLabel={t("plans.noAssessment")}
          className="sm:col-span-2"
          error={errorOf("assessment_id")}
        />
        <SelectField control={form.control} name="current_cefr_level" label={t("plans.fields.currentLevel")} options={levels} allowEmpty emptyLabel={t("common.notSet")} />
        <SelectField control={form.control} name="target_cefr_level" label={t("plans.fields.targetLevel")} options={levels} allowEmpty emptyLabel={t("common.notSet")} />
      </FormSection>
      <FormSection title={t("plans.sections.goals")}>
        <TextareaField register={form.register} name="objectives" label={t("plans.fields.objectives")} className="sm:col-span-2" error={errorOf("objectives")} />
        <TextField register={form.register} name="focus_skills" label={t("plans.fields.focusSkills")} description={t("plans.fields.focusSkillsHint")} error={errorOf("focus_skills")} />
        <SelectField
          control={form.control}
          name="recommended_category_id"
          label={t("plans.fields.category")}
          options={categoryOptions}
          allowEmpty
          emptyLabel={t("common.notSet")}
        />
        <TextareaField register={form.register} name="weaknesses" label={t("plans.fields.weaknesses")} className="sm:col-span-2" error={errorOf("weaknesses")} />
      </FormSection>
      <FormSection title={t("plans.sections.estimate")}>
        <p className="text-sm text-muted-foreground sm:col-span-2">{t("plans.estimatesNote")}</p>
        <TextField register={form.register} name="estimated_weeks" type="number" inputMode="numeric" label={t("plans.fields.estimatedWeeks")} error={errorOf("estimated_weeks")} />
        <TextField register={form.register} name="estimated_sessions" type="number" inputMode="numeric" label={t("plans.fields.estimatedSessions")} error={errorOf("estimated_sessions")} />
        <TextField register={form.register} name="sessions_per_week" inputMode="decimal" dir="ltr" label={t("plans.fields.sessionsPerWeek")} error={errorOf("sessions_per_week")} />
        <SelectField control={form.control} name="status" label={t("plans.fields.status")} required options={enumOptions(t, "planStatus", PLAN_STATUSES)} />
        <TextareaField register={form.register} name="notes" label={t("plans.fields.notes")} className="sm:col-span-2" error={errorOf("notes")} />
      </FormSection>
      <FormActions
        pending={pending}
        submitLabel={t("actions.save")}
        cancelHref={plan.id ? `/learning-plans/${plan.id}` : `/students/${studentId}?tab=plans`}
      />
    </form>
  );
}
