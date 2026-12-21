"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FormActions } from "@/components/forms/form-actions";
import { FormSection, SelectField, TextareaField, TextField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { businessToday } from "@/lib/dates";
import { DELIVERY_TYPES, ENROLLMENT_STATUSES } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { saveEnrollment } from "./actions";
import { enrollmentSchema } from "./schemas";

export type EnrollmentValues = {
  id: string | null;
  category_id: string | null;
  delivery_type: (typeof DELIVERY_TYPES)[number] | null;
  learning_plan_id: string | null;
  enrolled_on: string | null;
  starts_on: string | null;
  ends_on: string | null;
  status: (typeof ENROLLMENT_STATUSES)[number];
  default_duration_minutes: number | null;
  notes: string | null;
};

export type GroupOption = Option & { category_id: string };

export function EnrollmentForm({
  studentId,
  enrollment,
  categoryOptions,
  planOptions,
  groupOptions = [],
  cancelHref,
}: {
  studentId: string;
  enrollment: EnrollmentValues;
  categoryOptions: Option[];
  planOptions: Option[];
  groupOptions?: GroupOption[];
  cancelHref: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const isEdit = Boolean(enrollment.id);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: enrollmentSchema,
    defaultValues: {
      ...enrollment,
      student_id: studentId,
      category_id: enrollment.category_id ?? undefined,
      delivery_type: enrollment.delivery_type ?? undefined,
      enrolled_on: enrollment.enrolled_on ?? businessToday(),
      starts_on: enrollment.starts_on ?? "",
      ends_on: enrollment.ends_on ?? "",
      default_duration_minutes: enrollment.default_duration_minutes ?? "",
      notes: enrollment.notes ?? "",
      group_id: null,
    },
    action: saveEnrollment,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      router.push(`/students/${studentId}?tab=enrollments`);
      router.refresh();
    },
  });

  const deliveryType = form.watch("delivery_type");
  const categoryId = form.watch("category_id");
  const groupsForCategory = groupOptions.filter((g) => g.category_id === categoryId);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSection title={isEdit ? t("enrollments.edit") : t("enrollments.new")}>
        <SelectField
          control={form.control}
          name="category_id"
          label={t("enrollments.fields.category")}
          required
          options={categoryOptions}
          error={errorOf("category_id")}
        />
        {isEdit ? (
          <div className="space-y-1.5 text-sm">
            <p className="font-medium">{t("enrollments.fields.deliveryType")}</p>
            <p>{enrollment.delivery_type ? t(`enums.deliveryType.${enrollment.delivery_type}`) : "—"}</p>
            <p className="text-xs text-muted-foreground">{t("enrollments.fields.deliveryTypeLocked")}</p>
          </div>
        ) : (
          <SelectField
            control={form.control}
            name="delivery_type"
            label={t("enrollments.fields.deliveryType")}
            required
            options={enumOptions(t, "deliveryType", DELIVERY_TYPES)}
            error={errorOf("delivery_type")}
          />
        )}
        {!isEdit && deliveryType === "group" && (
          <SelectField
            control={form.control}
            name="group_id"
            label={t("enrollments.fields.group")}
            description={t("enrollments.fields.groupHint")}
            options={groupsForCategory}
            allowEmpty
            emptyLabel={t("enrollments.noGroup")}
            className="sm:col-span-2"
            error={errorOf("group_id")}
          />
        )}
        <SelectField
          control={form.control}
          name="learning_plan_id"
          label={t("enrollments.fields.plan")}
          options={planOptions}
          allowEmpty
          emptyLabel={t("enrollments.noPlan")}
          className="sm:col-span-2"
          error={errorOf("learning_plan_id")}
        />
        <TextField register={form.register} name="enrolled_on" type="date" required label={t("enrollments.fields.enrolledOn")} error={errorOf("enrolled_on")} />
        <SelectField
          control={form.control}
          name="status"
          label={t("enrollments.fields.status")}
          required
          options={enumOptions(t, "enrollmentStatus", ENROLLMENT_STATUSES)}
        />
        <TextField register={form.register} name="starts_on" type="date" label={t("enrollments.fields.startsOn")} error={errorOf("starts_on")} />
        <TextField register={form.register} name="ends_on" type="date" label={t("enrollments.fields.endsOn")} error={errorOf("ends_on")} />
        <TextField
          register={form.register}
          name="default_duration_minutes"
          type="number"
          inputMode="numeric"
          label={t("enrollments.fields.duration")}
          error={errorOf("default_duration_minutes")}
        />
        <TextareaField register={form.register} name="notes" label={t("enrollments.fields.notes")} className="sm:col-span-2" error={errorOf("notes")} />
        <p className="text-sm text-muted-foreground sm:col-span-2">{t("enrollments.pricingLater")}</p>
      </FormSection>
      <FormActions pending={pending} submitLabel={t("actions.save")} cancelHref={cancelHref} />
    </form>
  );
}
