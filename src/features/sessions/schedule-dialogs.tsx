"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DateField, SelectField, TextField, TimeField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import type { Locale } from "@/i18n/config";
import { businessToday } from "@/lib/dates";
import { addDays, orderedWeekdays, weekdayName } from "@/lib/schedule";
import { addSchedule, changeSchedule, endSchedule } from "./actions";
import { changeScheduleSchema, endScheduleSchema, scheduleSchema } from "./schemas";

function useWeekdayOptions() {
  const locale = useLocale() as Locale;
  return orderedWeekdays(locale).map((d) => ({ value: String(d), label: weekdayName(d, locale) }));
}

export function AddScheduleDialog({
  enrollmentId,
  groupId,
  defaultDuration,
  defaultFrom,
}: {
  enrollmentId?: string;
  groupId?: string;
  defaultDuration: number;
  defaultFrom?: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const weekdays = useWeekdayOptions();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: scheduleSchema,
    defaultValues: {
      enrollment_id: enrollmentId ?? null,
      group_id: groupId ?? null,
      weekday: undefined,
      start_time: "",
      duration_minutes: defaultDuration,
      effective_from: defaultFrom && defaultFrom > businessToday() ? defaultFrom : businessToday(),
      effective_until: null,
      location: "",
      meeting_url: "",
    },
    action: addSchedule,
    onSuccess: (data) => {
      toast.success(t("sessions.schedule.added", { count: data?.created ?? 0 }));
      setOpen(false);
      form.reset();
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus aria-hidden />
          {t("sessions.schedule.add")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("sessions.schedule.add")}</DialogTitle>
            <DialogDescription>{t("sessions.schedule.addHint")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField control={form.control} name="weekday" required label={t("sessions.fields.weekday")} options={weekdays} error={errorOf("weekday")} />
            <TimeField control={form.control} name="start_time" required label={t("sessions.fields.startTime")} error={errorOf("start_time")} />
            <TextField register={form.register} name="duration_minutes" type="number" inputMode="numeric" required label={t("sessions.fields.duration")} error={errorOf("duration_minutes")} />
            <DateField control={form.control} name="effective_from" required minDate={businessToday()} label={t("sessions.fields.effectiveFrom")} error={errorOf("effective_from")} />
            <DateField control={form.control} name="effective_until" label={t("sessions.fields.effectiveUntil")} description={t("sessions.schedule.untilHint")} error={errorOf("effective_until")} />
            <TextField register={form.register} name="location" label={t("sessions.fields.location")} error={errorOf("location")} />
            <TextField register={form.register} name="meeting_url" type="url" label={t("sessions.fields.meetingUrl")} error={errorOf("meeting_url")} className="sm:col-span-2" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("actions.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export type ScheduleSummary = {
  id: string;
  weekday: number;
  start_time: string;
  duration_minutes: number;
  effective_from: string;
  location: string | null;
  meeting_url: string | null;
};

/** "This and following": pick the first date the new time applies to. Earlier sessions keep their time. */
export function ChangeScheduleDialog({ schedule }: { schedule: ScheduleSummary }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const weekdays = useWeekdayOptions();
  const today = businessToday();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: changeScheduleSchema,
    defaultValues: {
      schedule_id: schedule.id,
      from: schedule.effective_from > today ? schedule.effective_from : addDays(today, 1),
      weekday: schedule.weekday,
      start_time: schedule.start_time.slice(0, 5),
      duration_minutes: schedule.duration_minutes,
      location: schedule.location ?? "",
      meeting_url: schedule.meeting_url ?? "",
    },
    action: changeSchedule,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">{t("sessions.schedule.change")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("sessions.schedule.change")}</DialogTitle>
            <DialogDescription>{t("sessions.schedule.changeHint")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <DateField control={form.control} name="from" required minDate={businessToday()} label={t("sessions.fields.changeFrom")} error={errorOf("from")} className="sm:col-span-2" />
            <SelectField control={form.control} name="weekday" required label={t("sessions.fields.weekday")} options={weekdays} error={errorOf("weekday")} />
            <TimeField control={form.control} name="start_time" required label={t("sessions.fields.startTime")} error={errorOf("start_time")} />
            <TextField register={form.register} name="duration_minutes" type="number" inputMode="numeric" required label={t("sessions.fields.duration")} error={errorOf("duration_minutes")} />
            <TextField register={form.register} name="location" label={t("sessions.fields.location")} error={errorOf("location")} />
            <TextField register={form.register} name="meeting_url" type="url" label={t("sessions.fields.meetingUrl")} error={errorOf("meeting_url")} className="sm:col-span-2" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("actions.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EndScheduleDialog({ scheduleId }: { scheduleId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: endScheduleSchema,
    defaultValues: { schedule_id: scheduleId, last_date: businessToday() },
    action: endSchedule,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">{t("sessions.schedule.end")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("sessions.schedule.end")}</DialogTitle>
            <DialogDescription>{t("sessions.schedule.endHint")}</DialogDescription>
          </DialogHeader>
          <DateField control={form.control} name="last_date" required label={t("sessions.fields.lastDate")} error={errorOf("last_date")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("sessions.schedule.end")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
