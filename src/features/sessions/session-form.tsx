"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";
import { FormActions } from "@/components/forms/form-actions";
import { DateField, FormSection, SelectField, TextareaField, TextField, TimeField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import type { Locale } from "@/i18n/config";
import { createSession, type ConflictSummary } from "./actions";
import { ConflictNotice } from "./conflict-notice";
import { SESSION_TYPES, sessionFormSchema } from "./schemas";

export function SessionForm({
  targetOptions,
  studentOptions,
  defaults,
  defaultDuration,
  cancelHref,
}: {
  targetOptions: Option[];
  studentOptions: Option[];
  defaults: { date: string; session_type?: string; target?: string; student_id?: string };
  defaultDuration: number;
  cancelHref: string;
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [conflicts, setConflicts] = useState<ConflictSummary[]>([]);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: sessionFormSchema,
    defaultValues: {
      session_type: (SESSION_TYPES as readonly string[]).includes(defaults.session_type ?? "")
        ? (defaults.session_type as (typeof SESSION_TYPES)[number])
        : "lesson",
      target: defaults.target ?? "",
      student_id: defaults.student_id ?? null,
      date: defaults.date,
      start_time: "",
      duration_minutes: defaultDuration,
      location: "",
      meeting_url: "",
      title: "",
      notes: "",
      force: false,
    },
    action: createSession,
    onSuccess: (data) => {
      if (data?.id) {
        toast.success(t("toast.created"));
        router.push(`/sessions/${data.id}`);
      } else {
        setConflicts(data?.conflicts ?? []);
      }
    },
  });
  const type = useWatch({ control: form.control, name: "session_type" });

  const saveAnyway = () => {
    form.setValue("force", true);
    void onSubmit();
  };

  return (
    <form onSubmit={(e) => { form.setValue("force", false); setConflicts([]); void onSubmit(e); }} noValidate className="space-y-8">
      <FormSection title={t("sessions.form.what")} description={t("sessions.form.whatHint")}>
        <SelectField
          control={form.control}
          name="session_type"
          required
          label={t("sessions.fields.type")}
          options={SESSION_TYPES.map((v) => ({ value: v, label: t(`enums.sessionType.${v}`) }))}
          error={errorOf("session_type")}
        />
        {type === "assessment" ? (
          <SelectField
            control={form.control}
            name="student_id"
            required
            label={t("sessions.fields.student")}
            options={studentOptions}
            placeholder={t("sessions.form.pickStudent")}
            error={errorOf("student_id")}
          />
        ) : (
          <SelectField
            control={form.control}
            name="target"
            required
            label={t("sessions.fields.for")}
            options={targetOptions}
            placeholder={t("sessions.form.pickTarget")}
            description={targetOptions.length === 0 ? t("sessions.form.noTargets") : undefined}
            error={errorOf("target")}
          />
        )}
        <TextField register={form.register} name="title" label={t("sessions.fields.title")} description={t("common.optional")} error={errorOf("title")} className="sm:col-span-2" />
      </FormSection>

      <FormSection title={t("sessions.form.when")}>
        <DateField control={form.control} name="date" required label={t("sessions.fields.date")} error={errorOf("date")} />
        <TimeField control={form.control} name="start_time" required label={t("sessions.fields.startTime")} error={errorOf("start_time")} />
        <TextField register={form.register} name="duration_minutes" type="number" inputMode="numeric" required label={t("sessions.fields.duration")} error={errorOf("duration_minutes")} />
        <p className="self-end pb-2 text-xs text-muted-foreground">{t("sessions.form.timeZone")}</p>
      </FormSection>

      <FormSection title={t("sessions.form.where")}>
        <TextField register={form.register} name="location" label={t("sessions.fields.location")} error={errorOf("location")} />
        <TextField register={form.register} name="meeting_url" type="url" label={t("sessions.fields.meetingUrl")} error={errorOf("meeting_url")} />
        <TextareaField register={form.register} name="notes" label={t("sessions.fields.notes")} error={errorOf("notes")} className="sm:col-span-2" />
      </FormSection>

      {conflicts.length > 0 && <ConflictNotice conflicts={conflicts} locale={locale} onSaveAnyway={saveAnyway} pending={pending} />}

      <FormActions pending={pending} submitLabel={t("actions.create")} cancelHref={cancelHref} />
    </form>
  );
}
