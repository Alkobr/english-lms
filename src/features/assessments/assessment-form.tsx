"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FormActions } from "@/components/forms/form-actions";
import { FormSection, SelectField, TextareaField, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { ASSESSMENT_KINDS, CEFR_LEVELS, type CefrLevel } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { businessToday } from "@/lib/dates";
import { saveAssessment } from "./actions";
import { assessmentSchema } from "./schemas";

export type AssessmentValues = {
  id: string;
  student_id: string;
  assessed_on: string;
  kind: (typeof ASSESSMENT_KINDS)[number];
  cefr_level: CefrLevel;
  target_cefr_level: CefrLevel | null;
  strengths: string | null;
  weaknesses: string | null;
  improvement_areas: string | null;
  goals: string | null;
  recommendations: string | null;
  notes: string | null;
};

export function AssessmentForm({
  studentId,
  assessment,
  isFirst,
}: {
  studentId: string;
  assessment?: AssessmentValues;
  isFirst?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: assessmentSchema,
    defaultValues: {
      id: assessment?.id ?? null,
      student_id: studentId,
      assessed_on: assessment?.assessed_on ?? businessToday(),
      kind: assessment?.kind ?? (isFirst ? "initial" : "follow_up"),
      cefr_level: assessment?.cefr_level,
      target_cefr_level: assessment?.target_cefr_level ?? null,
      strengths: assessment?.strengths ?? "",
      weaknesses: assessment?.weaknesses ?? "",
      improvement_areas: assessment?.improvement_areas ?? "",
      goals: assessment?.goals ?? "",
      recommendations: assessment?.recommendations ?? "",
      notes: assessment?.notes ?? "",
    },
    action: saveAssessment,
    successMessage: t("toast.saved"),
    onSuccess: (data) => {
      router.push(`/assessments/${(data as { id: string }).id}`);
      router.refresh();
    },
  });
  const levelOptions = CEFR_LEVELS.map((l) => ({ value: l, label: t(`enums.cefr.${l}`) }));

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <p className="text-sm text-muted-foreground">{t("assessments.free")}</p>
      <FormSection title={t("assessments.sections.result")}>
        <TextField register={form.register} name="assessed_on" type="date" label={t("assessments.fields.assessedOn")} required error={errorOf("assessed_on")} />
        <SelectField control={form.control} name="kind" label={t("assessments.fields.kind")} required options={enumOptions(t, "assessmentKind", ASSESSMENT_KINDS)} error={errorOf("kind")} />
        <SelectField
          control={form.control}
          name="cefr_level"
          label={t("assessments.fields.cefrLevel")}
          description={t("assessments.fields.cefrLevelHint")}
          required
          options={levelOptions}
          error={errorOf("cefr_level")}
        />
        <SelectField control={form.control} name="target_cefr_level" label={t("assessments.fields.targetLevel")} options={levelOptions} allowEmpty emptyLabel={t("common.notSet")} />
      </FormSection>
      <FormSection title={t("assessments.sections.findings")}>
        <TextareaField register={form.register} name="strengths" label={t("assessments.fields.strengths")} error={errorOf("strengths")} />
        <TextareaField register={form.register} name="weaknesses" label={t("assessments.fields.weaknesses")} error={errorOf("weaknesses")} />
        <TextareaField register={form.register} name="improvement_areas" label={t("assessments.fields.improvementAreas")} className="sm:col-span-2" error={errorOf("improvement_areas")} />
      </FormSection>
      <FormSection title={t("assessments.sections.plan")}>
        <TextareaField register={form.register} name="goals" label={t("assessments.fields.goals")} error={errorOf("goals")} />
        <TextareaField register={form.register} name="recommendations" label={t("assessments.fields.recommendations")} error={errorOf("recommendations")} />
        <TextareaField register={form.register} name="notes" label={t("assessments.fields.notes")} className="sm:col-span-2" error={errorOf("notes")} />
      </FormSection>
      <FormActions
        pending={pending}
        submitLabel={t("actions.save")}
        cancelHref={assessment ? `/assessments/${assessment.id}` : `/students/${studentId}?tab=assessments`}
      />
    </form>
  );
}
