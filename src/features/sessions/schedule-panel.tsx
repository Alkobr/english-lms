import { getLocale, getTranslations } from "next-intl/server";
import { CalendarClock, MapPin, Video } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { formatTimeOfDay, weekdayName } from "@/lib/schedule";
import { schedulesFor } from "@/server/queries/sessions";
import { AddScheduleDialog, ChangeScheduleDialog, EndScheduleDialog } from "./schedule-dialogs";

/**
 * The weekly times of an individual enrollment or a group. Sessions for the coming weeks are
 * created from these automatically; single sessions can still be moved one by one.
 */
export async function SchedulePanel({
  enrollmentId,
  groupId,
  defaultDuration,
  defaultFrom,
  canAdd,
  inactiveHint,
}: {
  enrollmentId?: string;
  groupId?: string;
  defaultDuration: number;
  defaultFrom?: string | null;
  canAdd: boolean;
  /** Shown when sessions are not being created (enrollment not active, group not active). */
  inactiveHint?: string;
}) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const { current, ended } = await schedulesFor({ enrollmentId, groupId });

  return (
    <section className="rounded-lg border bg-card" aria-labelledby="schedule-heading">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5">
        <div className="space-y-1">
          <h2 id="schedule-heading" className="panel-title flex items-center gap-2 text-[15px] leading-[22px] font-semibold">
            <CalendarClock className="size-4 text-primary" aria-hidden />
            {t("sessions.schedule.title")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("sessions.schedule.description")}</p>
        </div>
        {canAdd && (
          <AddScheduleDialog enrollmentId={enrollmentId} groupId={groupId} defaultDuration={defaultDuration} defaultFrom={defaultFrom ?? undefined} />
        )}
      </div>
      {inactiveHint && (
        <p role="status" className="border-b bg-warning-soft px-5 py-2.5 text-sm">
          {inactiveHint}
        </p>
      )}
      {current.length === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">{t("sessions.schedule.empty")}</p>
      ) : (
        <ul className="divide-y">
          {current.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm">
              <span className="min-w-24 font-medium">{weekdayName(s.weekday, locale)}</span>
              <span className="tabular-nums" dir="ltr">
                {formatTimeOfDay(s.start_time)}
              </span>
              <span className="text-muted-foreground">{t("sessions.minutes", { count: s.duration_minutes })}</span>
              {s.location && (
                <span className="flex items-center gap-1 text-muted-foreground" dir="auto">
                  <MapPin className="size-3.5" aria-hidden />
                  {s.location}
                </span>
              )}
              {s.meeting_url && (
                <a href={s.meeting_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                  <Video className="size-3.5" aria-hidden />
                  {t("sessions.fields.meetingUrl")}
                </a>
              )}
              <span className="text-xs text-muted-foreground tabular-nums">
                {s.effective_until
                  ? t("sessions.schedule.between", { from: formatDate(s.effective_from, locale), until: formatDate(s.effective_until, locale) })
                  : t("sessions.schedule.since", { from: formatDate(s.effective_from, locale) })}
              </span>
              <span className="ms-auto flex gap-1">
                <ChangeScheduleDialog
                  schedule={{
                    id: s.id,
                    weekday: s.weekday,
                    start_time: s.start_time,
                    duration_minutes: s.duration_minutes,
                    effective_from: s.effective_from,
                    location: s.location,
                    meeting_url: s.meeting_url,
                  }}
                />
                <EndScheduleDialog scheduleId={s.id} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {ended.length > 0 && (
        <details className="border-t px-5 py-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">{t("sessions.schedule.ended", { count: ended.length })}</summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {ended.map((s) => (
              <li key={s.id} className="flex flex-wrap gap-x-3">
                <span>{weekdayName(s.weekday, locale)}</span>
                <span className="tabular-nums" dir="ltr">{formatTimeOfDay(s.start_time)}</span>
                <span className="tabular-nums">
                  {t("sessions.schedule.between", { from: formatDate(s.effective_from, locale), until: formatDate(s.effective_until, locale) })}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
