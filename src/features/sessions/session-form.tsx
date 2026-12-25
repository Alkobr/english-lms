"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useWatch } from "react-hook-form";
import { CalendarDays, Clock, MapPin, UserRound } from "lucide-react";
import { toast } from "sonner";
import { ComboboxField, SegmentedField, type ChoiceOption } from "@/components/forms/choice-fields";
import { DateField, TextareaField, TextField, TimeField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { businessToday, formatDate } from "@/lib/dates";
import { minStartTime, TIME_OF_DAY } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { createSession, type ConflictSummary } from "./actions";
import { ConflictNotice } from "./conflict-notice";
import { useBusyTimes } from "./use-busy";
import { SESSION_TYPES, sessionFormSchema } from "./schemas";

const DURATIONS = [30, 45, 60, 90, 120];

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Booking a single session: one column of steps (what, who, when, where) and a live summary. */
export function SessionForm({
  targetOptions,
  studentOptions,
  defaults,
  defaultDuration,
  cancelHref,
}: {
  targetOptions: ChoiceOption[];
  studentOptions: ChoiceOption[];
  defaults: { date: string; time?: string; session_type?: string; target?: string; student_id?: string };
  defaultDuration: number;
  cancelHref: string;
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [conflicts, setConflicts] = useState<ConflictSummary[]>([]);
  const today = businessToday();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: sessionFormSchema,
    defaultValues: {
      session_type: (SESSION_TYPES as readonly string[]).includes(defaults.session_type ?? "")
        ? (defaults.session_type as (typeof SESSION_TYPES)[number])
        : "lesson",
      target: defaults.target ?? "",
      student_id: defaults.student_id ?? null,
      date: defaults.date < today ? today : defaults.date,
      start_time: defaults.time && TIME_OF_DAY.test(defaults.time) ? defaults.time : "",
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
  const [type, targetValue, studentValue, date, start, duration, location] = useWatch({
    control: form.control,
    name: ["session_type", "target", "student_id", "date", "start_time", "duration_minutes", "location"],
  });
  const minutes = Number(duration) || 0;
  const who =
    type === "assessment"
      ? studentOptions.find((o) => o.value === studentValue)?.label
      : targetOptions.find((o) => o.value === targetValue)?.label;
  const minTime = typeof date === "string" ? minStartTime(date) : undefined;
  const busy = useBusyTimes({ date, start, duration });

  const submit = (force: boolean) => {
    form.setValue("force", force);
    if (!force) setConflicts([]);
    void onSubmit();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="divide-y rounded-lg border bg-card">
        <div role="group" aria-label={t("sessions.form.what")} className="space-y-4 p-5">
          <SegmentedField
            control={form.control}
            name="session_type"
            label={t("sessions.fields.type")}
            options={SESSION_TYPES.map((v) => ({ value: v, label: t(`enums.sessionType.${v}`), hint: t(`sessions.form.typeHint.${v}`) }))}
            error={errorOf("session_type")}
          />
          {type === "assessment" ? (
            <ComboboxField
              control={form.control}
              name="student_id"
              required
              label={t("sessions.fields.student")}
              options={studentOptions}
              placeholder={t("sessions.form.pickStudent")}
              error={errorOf("student_id")}
            />
          ) : (
            <ComboboxField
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
        </div>

        <div role="group" aria-labelledby="when-heading" className="space-y-4 p-5">
          <h3 id="when-heading" className="text-sm font-semibold">{t("sessions.form.when")}</h3>
          <div className="grid gap-4 sm:grid-cols-[auto_auto] sm:justify-start">
            <DateField control={form.control} name="date" required minDate={today} label={t("sessions.fields.date")} error={errorOf("date")} />
            <TimeField control={form.control} name="start_time" required minTime={minTime} takenBy={busy.takenBy} label={t("sessions.fields.startTime")} error={errorOf("start_time")} />
          </div>
          {busy.clash && (
            <p role="alert" className="rounded-md border border-danger/25 bg-danger-soft px-3 py-2 text-sm text-danger">
              {t("sessions.form.clash", { who: busy.clash })}
            </p>
          )}
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("sessions.fields.duration")}</p>
            <div className="flex flex-wrap items-start gap-1.5">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={minutes === d}
                  onClick={() => form.setValue("duration_minutes", d, { shouldValidate: true })}
                  className={cn(
                    "h-9 rounded-md border px-3 text-sm tabular-nums transition-colors",
                    minutes === d ? "border-primary bg-accent font-medium text-accent-foreground ring-1 ring-primary" : "border-input bg-card hover:bg-muted",
                  )}
                >
                  {t("sessions.minutes", { count: d })}
                </button>
              ))}
              <TextField
                register={form.register}
                name="duration_minutes"
                type="number"
                inputMode="numeric"
                label={t("sessions.form.otherLength")}
                error={errorOf("duration_minutes")}
                className="w-24 gap-0 [&_label]:sr-only"
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t("sessions.form.timeZone")}</p>
        </div>

        <div role="group" aria-labelledby="where-heading" className="grid gap-4 p-5 sm:grid-cols-2">
          <h3 id="where-heading" className="text-sm font-semibold sm:col-span-2">{t("sessions.form.where")}</h3>
          <TextField register={form.register} name="location" label={t("sessions.fields.location")} error={errorOf("location")} />
          <TextField register={form.register} name="meeting_url" type="url" label={t("sessions.fields.meetingUrl")} error={errorOf("meeting_url")} />
          <details className="sm:col-span-2">
            <summary className="cursor-pointer text-sm text-primary hover:underline">{t("sessions.form.more")}</summary>
            <div className="mt-3 grid gap-4">
              <TextField register={form.register} name="title" label={t("sessions.fields.title")} description={t("sessions.form.titleHint")} error={errorOf("title")} />
              <TextareaField register={form.register} name="notes" label={t("sessions.fields.notes")} error={errorOf("notes")} />
            </div>
          </details>
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20">
        <section className="rounded-lg border bg-card p-5" aria-labelledby="summary-heading">
          <h2 id="summary-heading" className="panel-title text-[15px] font-semibold">{t("sessions.form.summary")}</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex gap-3">
              <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div>
                <dt className="sr-only">{t("sessions.fields.for")}</dt>
                <dd className={cn(!who && "text-muted-foreground")} dir="auto">{who ?? t("sessions.form.notChosen")}</dd>
                <dd className="text-xs text-muted-foreground">{t(`enums.sessionType.${type ?? "lesson"}`)}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <dt className="sr-only">{t("sessions.fields.date")}</dt>
              <dd>{typeof date === "string" && date ? formatDate(date, locale, "long") : t("sessions.form.notChosen")}</dd>
            </div>
            <div className="flex gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <dt className="sr-only">{t("sessions.fields.time")}</dt>
              <dd className={cn("tabular-nums", !start && "text-muted-foreground")}>
                {start ? (
                  <>
                    <span dir="ltr">{String(start)}–{addMinutes(String(start), minutes)}</span>{" "}
                    <span className="text-muted-foreground">· {t("sessions.minutes", { count: minutes })}</span>
                  </>
                ) : (
                  t("sessions.form.notChosen")
                )}
              </dd>
            </div>
            {location && (
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <dt className="sr-only">{t("sessions.fields.location")}</dt>
                <dd dir="auto">{String(location)}</dd>
              </div>
            )}
          </dl>
        </section>

        {conflicts.length > 0 && <ConflictNotice conflicts={conflicts} locale={locale} onSaveAnyway={() => submit(true)} pending={pending} />}

        <div className="flex flex-col gap-2">
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t("actions.saving") : t("sessions.form.book")}
          </Button>
          <Button variant="ghost" asChild className="w-full">
            <Link href={cancelHref}>{t("actions.cancel")}</Link>
          </Button>
        </div>
      </aside>
    </form>
  );
}
