"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { FormActions } from "@/components/forms/form-actions";
import { FormSection, SelectField, TextareaField, TextField, DateField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { GENDERS, RELATIONSHIPS } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { businessToday } from "@/lib/dates";
import { createStudent, updateStudent } from "./actions";
import { EDITABLE_STUDENT_STATUSES, studentCreateSchema, studentUpdateSchema } from "./schemas";

export type StudentFormValues = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  social_handle: string | null;
  date_of_birth: string | null;
  gender: (typeof GENDERS)[number] | null;
  address: string | null;
  school_grade: number | null;
  registration_date: string;
  status: (typeof EDITABLE_STUDENT_STATUSES)[number];
  notes: string | null;
};

export function StudentForm({ student }: { student?: StudentFormValues }) {
  return student ? <EditStudentForm student={student} /> : <CreateStudentForm />;
}

function CreateStudentForm() {
  const t = useTranslations();
  const router = useRouter();
  const [duplicate, setDuplicate] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: studentCreateSchema,
    defaultValues: {
      full_name: "",
      phone: "",
      email: "",
      social_handle: "",
      date_of_birth: "",
      gender: null,
      address: "",
      school_grade: "",
      registration_date: businessToday(),
      status: "prospect",
      notes: "",
      guardian_name: "",
      guardian_phone: "",
      guardian_relationship: "guardian",
      confirm_duplicate: false,
    },
    action: createStudent,
    successMessage: t("toast.created"),
    onSuccess: (data) => router.push(`/students/${(data as { id: string }).id}`),
    onError: (error) => {
      if (error === "possibleDuplicate") {
        setDuplicate(true);
        form.setValue("confirm_duplicate", true);
        return true;
      }
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <StudentFields form={form} errorOf={errorOf} />
      <FormSection title={t("students.sections.guardian")}>
        <p className="text-sm text-muted-foreground sm:col-span-2">{t("students.guardianHint")}</p>
        <TextField register={form.register} name="guardian_name" label={t("students.fields.guardianName")} error={errorOf("guardian_name")} />
        <TextField register={form.register} name="guardian_phone" type="tel" label={t("students.fields.guardianPhone")} error={errorOf("guardian_phone")} />
        <SelectField
          control={form.control}
          name="guardian_relationship"
          label={t("students.fields.relationship")}
          options={enumOptions(t, "relationship", RELATIONSHIPS)}
        />
      </FormSection>
      {duplicate && (
        <p role="alert" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          {t("students.duplicateConfirm")}
        </p>
      )}
      <FormActions pending={pending} submitLabel={duplicate ? t("students.saveAnyway") : t("actions.save")} cancelHref="/students" />
    </form>
  );
}

function EditStudentForm({ student }: { student: StudentFormValues }) {
  const t = useTranslations();
  const router = useRouter();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: studentUpdateSchema,
    defaultValues: {
      ...student,
      phone: student.phone ?? "",
      email: student.email ?? "",
      social_handle: student.social_handle ?? "",
      date_of_birth: student.date_of_birth ?? "",
      address: student.address ?? "",
      school_grade: student.school_grade ?? "",
      notes: student.notes ?? "",
    },
    action: updateStudent,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      router.push(`/students/${student.id}`);
      router.refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <StudentFields form={form} errorOf={errorOf} />
      <FormActions pending={pending} submitLabel={t("actions.save")} cancelHref={`/students/${student.id}`} />
    </form>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function StudentFields({ form, errorOf }: { form: any; errorOf: (n: string) => string | undefined }) {
  const t = useTranslations();
  return (
    <>
      <FormSection title={t("students.sections.personal")}>
        <TextField register={form.register} name="full_name" label={t("students.fields.fullName")} required error={errorOf("full_name")} className="sm:col-span-2" />
        <DateField control={form.control} name="date_of_birth" yearRange={[1940, new Date().getFullYear()]} label={t("students.fields.dateOfBirth")} error={errorOf("date_of_birth")} />
        <SelectField
          control={form.control}
          name="gender"
          label={t("students.fields.gender")}
          options={enumOptions(t, "gender", GENDERS)}
          allowEmpty
          emptyLabel={t("common.notSet")}
        />
        <TextField
          register={form.register}
          name="school_grade"
          type="number"
          inputMode="numeric"
          label={t("students.fields.schoolGrade")}
          description={t("students.fields.schoolGradeHint")}
          error={errorOf("school_grade")}
        />
        <TextField register={form.register} name="address" label={t("students.fields.address")} error={errorOf("address")} />
      </FormSection>
      <FormSection title={t("students.sections.contact")}>
        <TextField register={form.register} name="phone" type="tel" autoComplete="off" label={t("students.fields.phone")} error={errorOf("phone")} />
        <TextField register={form.register} name="email" type="email" autoComplete="off" label={t("students.fields.email")} error={errorOf("email")} />
        <TextField
          register={form.register}
          name="social_handle"
          dir="ltr"
          label={t("students.fields.socialHandle")}
          description={t("students.fields.socialHandleHint")}
          error={errorOf("social_handle")}
        />
      </FormSection>
      <FormSection title={t("students.sections.status")}>
        <DateField control={form.control} name="registration_date" label={t("students.fields.registrationDate")} required error={errorOf("registration_date")} />
        <SelectField
          control={form.control}
          name="status"
          label={t("students.fields.status")}
          required
          options={enumOptions(t, "studentStatus", EDITABLE_STUDENT_STATUSES)}
          error={errorOf("status")}
        />
        <TextareaField register={form.register} name="notes" label={t("students.fields.notes")} rows={4} className="sm:col-span-2" error={errorOf("notes")} />
      </FormSection>
    </>
  );
}
