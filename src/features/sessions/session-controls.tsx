"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CalendarClock, Check, CircleSlash, RotateCcw, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DateField, TextareaField, TextField, TimeField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { businessToday } from "@/lib/dates";
import { minStartTime } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { useWatch } from "react-hook-form";
import { rescheduleSession, saveAttendance, saveSessionDetails, setSessionStatus, type ConflictSummary } from "./actions";
import { ConflictNotice } from "./conflict-notice";
import { useBusyTimes } from "./use-busy";
import { ATTENDANCE, rescheduleSchema, sessionDetailsSchema } from "./schemas";

function useStatusAction() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (session_id: string, status: string, reason?: string, done?: () => void) =>
    start(async () => {
      const r = await setSessionStatus({ session_id, status, reason });
      if (r.ok) {
        toast.success(t("toast.saved"));
        done?.();
        router.refresh();
      } else toast.error(t.has(`errors.${r.error}`) ? t(`errors.${r.error}`) : t("errors.generic"));
    });
  return { pending, run };
}

/** Status buttons that fit the session's state. Past sessions can be completed or marked no-show. */
export function StatusControls({ sessionId, status, started }: { sessionId: string; status: string; started: boolean }) {
  const t = useTranslations();
  const { pending, run } = useStatusAction();
  if (status === "cancelled") {
    return started ? null : (
      <Button size="sm" variant="outline" disabled={pending} onClick={() => run(sessionId, "scheduled")}>
        <RotateCcw aria-hidden />
        {t("sessions.actions.restore")}
      </Button>
    );
  }
  if (status === "completed" || status === "no_show") {
    return (
      <Button size="sm" variant="outline" disabled={pending} onClick={() => run(sessionId, "scheduled")}>
        <RotateCcw aria-hidden />
        {t("sessions.actions.reopen")}
      </Button>
    );
  }
  return (
    <>
      {started && (
        <>
          <Button size="sm" disabled={pending} onClick={() => run(sessionId, "completed")}>
            <Check aria-hidden />
            {t("sessions.actions.complete")}
          </Button>
          <ReasonDialog
            sessionId={sessionId}
            status="no_show"
            icon={<UserX aria-hidden />}
            label={t("sessions.actions.noShow")}
            title={t("sessions.actions.noShowTitle")}
          />
        </>
      )}
      <ReasonDialog
        sessionId={sessionId}
        status="cancelled"
        icon={<CircleSlash aria-hidden />}
        label={t("sessions.actions.cancel")}
        title={t("sessions.actions.cancelTitle")}
        description={t("sessions.actions.cancelBody")}
      />
    </>
  );
}

function ReasonDialog({
  sessionId,
  status,
  icon,
  label,
  title,
  description,
}: {
  sessionId: string;
  status: "cancelled" | "no_show";
  icon: React.ReactNode;
  label: string;
  title: string;
  description?: string;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { pending, run } = useStatusAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          {icon}
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="status-reason">{t("sessions.fields.reason")}</Label>
          <Textarea id="status-reason" dir="auto" rows={3} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
          <Button type="button" disabled={pending} onClick={() => run(sessionId, status, reason, () => setOpen(false))}>
            {pending ? t("actions.saving") : t("actions.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** "This session only": moves one session; the weekly time stays as it is. */
export function RescheduleDialog({
  sessionId,
  date,
  startTime,
  duration,
}: {
  sessionId: string;
  date: string;
  startTime: string;
  duration: number;
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [conflicts, setConflicts] = useState<ConflictSummary[]>([]);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: rescheduleSchema,
    defaultValues: { session_id: sessionId, date: date < businessToday() ? businessToday() : date, start_time: startTime, duration_minutes: duration, force: false },
    action: rescheduleSession,
    onSuccess: (data) => {
      if (data?.moved) {
        toast.success(t("toast.saved"));
        setOpen(false);
        setConflicts([]);
        router.refresh();
      } else setConflicts(data?.conflicts ?? []);
    },
  });
  const [watchedDate, watchedStart, watchedDuration] = useWatch({ control: form.control, name: ["date", "start_time", "duration_minutes"] });
  const minTime = typeof watchedDate === "string" ? minStartTime(watchedDate) : undefined;
  const busy = useBusyTimes({ date: open ? watchedDate : null, start: watchedStart, duration: watchedDuration, exclude: sessionId });
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setConflicts([]);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <CalendarClock aria-hidden />
          {t("sessions.actions.reschedule")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          onSubmit={(e) => {
            form.setValue("force", false);
            setConflicts([]);
            void onSubmit(e);
          }}
          noValidate
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>{t("sessions.actions.reschedule")}</DialogTitle>
            <DialogDescription>{t("sessions.actions.rescheduleBody")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <DateField control={form.control} name="date" required minDate={businessToday()} label={t("sessions.fields.date")} error={errorOf("date")} className="sm:col-span-2" />
            <TimeField control={form.control} name="start_time" required minTime={minTime} takenBy={busy.takenBy} label={t("sessions.fields.startTime")} error={errorOf("start_time")} />
            <TextField register={form.register} name="duration_minutes" type="number" inputMode="numeric" required label={t("sessions.fields.duration")} error={errorOf("duration_minutes")} />
          </div>
          {busy.clash && (
            <p role="alert" className="rounded-md border border-danger/25 bg-danger-soft px-3 py-2 text-sm text-danger">
              {t("sessions.form.clash", { who: busy.clash })}
            </p>
          )}
          {conflicts.length > 0 && (
            <ConflictNotice
              conflicts={conflicts}
              locale={locale}
              pending={pending}
              onSaveAnyway={() => {
                form.setValue("force", true);
                void onSubmit();
              }}
            />
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("actions.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DetailsDialog({
  sessionId,
  values,
}: {
  sessionId: string;
  values: { title: string | null; location: string | null; meeting_url: string | null; notes: string | null };
}) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: sessionDetailsSchema,
    defaultValues: {
      session_id: sessionId,
      title: values.title ?? "",
      location: values.location ?? "",
      meeting_url: values.meeting_url ?? "",
      notes: values.notes ?? "",
    },
    action: saveSessionDetails,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">{t("actions.edit")}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("sessions.detailsTitle")}</DialogTitle>
          </DialogHeader>
          <TextField register={form.register} name="title" label={t("sessions.fields.title")} error={errorOf("title")} />
          <TextField register={form.register} name="location" label={t("sessions.fields.location")} error={errorOf("location")} />
          <TextField register={form.register} name="meeting_url" type="url" label={t("sessions.fields.meetingUrl")} error={errorOf("meeting_url")} />
          <TextareaField register={form.register} name="notes" label={t("sessions.fields.notes")} error={errorOf("notes")} rows={4} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("actions.cancel")}</Button>
            <Button type="submit" disabled={pending}>{pending ? t("actions.saving") : t("actions.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export type AttendanceRow = {
  id: string;
  student_id: string | null;
  student_name: string | null;
  attendance: string;
  attendance_note: string | null;
};

/** One row per participant: tap a mark, add a short note, save once. */
export function AttendanceForm({ sessionId, rows, disabled }: { sessionId: string; rows: AttendanceRow[]; disabled: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState(() =>
    Object.fromEntries(rows.map((r) => [r.id, { attendance: r.attendance, attendance_note: r.attendance_note ?? "" }])),
  );
  const dirty = rows.some(
    (r) => state[r.id].attendance !== r.attendance || state[r.id].attendance_note !== (r.attendance_note ?? ""),
  );
  const markAll = (value: string) =>
    setState((s) => Object.fromEntries(Object.entries(s).map(([id, v]) => [id, { ...v, attendance: value }])));
  const save = () =>
    start(async () => {
      const r = await saveAttendance({
        session_id: sessionId,
        rows: rows.map((row) => ({ id: row.id, ...state[row.id] })),
      });
      if (r.ok) {
        toast.success(t("toast.saved"));
        router.refresh();
      } else toast.error(t.has(`errors.${r.error}`) ? t(`errors.${r.error}`) : t("errors.generic"));
    });

  return (
    <div className="space-y-3">
      {!disabled && rows.length > 1 && (
        <Button type="button" size="sm" variant="ghost" onClick={() => markAll("present")}>
          {t("sessions.attendance.allPresent")}
        </Button>
      )}
      <ul className="divide-y rounded-lg border bg-card">
        {rows.map((r) => (
          <li key={r.id} className="space-y-2 p-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="min-w-36 text-sm font-medium" dir="auto">{r.student_name}</span>
              <div role="radiogroup" aria-label={r.student_name ?? ""} className="flex flex-wrap gap-1">
                {ATTENDANCE.filter((a) => a !== "pending").map((a) => {
                  const active = state[r.id].attendance === a;
                  return (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={disabled}
                      onClick={() =>
                        setState((s) => ({ ...s, [r.id]: { ...s[r.id], attendance: active ? "pending" : a } }))
                      }
                      className={cn(
                        "h-8 rounded-md border px-3 text-xs font-medium transition-colors disabled:opacity-50",
                        active
                          ? a === "present"
                            ? "border-success bg-success-soft text-success"
                            : a === "absent"
                              ? "border-danger bg-danger-soft text-danger"
                              : a === "late"
                                ? "border-info bg-info-soft text-info"
                                : "border-warning bg-warning-soft text-warning"
                          : "bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t(`enums.attendance.${a}`)}
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              aria-label={t("sessions.attendance.note")}
              placeholder={t("sessions.attendance.note")}
              dir="auto"
              disabled={disabled}
              maxLength={500}
              value={state[r.id].attendance_note}
              onChange={(e) => setState((s) => ({ ...s, [r.id]: { ...s[r.id], attendance_note: e.target.value } }))}
              className="h-8 w-full rounded-md border border-input bg-card px-2 text-sm placeholder:text-muted-foreground/70 disabled:opacity-50"
            />
          </li>
        ))}
      </ul>
      {!disabled && (
        <div className="flex justify-end">
          <Button type="button" disabled={!dirty || pending} onClick={save}>
            {pending ? t("actions.saving") : t("sessions.attendance.save")}
          </Button>
        </div>
      )}
    </div>
  );
}
