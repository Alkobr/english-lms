import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, MapPin, Repeat, Video } from "lucide-react";
import { LevelBadge, StatusBadge } from "@/components/data/status-badge";
import { SessionSyncStatus } from "@/features/calendar-sync/session-sync-status";
import { AttendanceForm, DetailsDialog, RescheduleDialog, StatusControls } from "@/features/sessions/session-controls";
import { sessionCategory, sessionStatusTone, sessionWho } from "@/features/sessions/session-meta";
import type { Locale } from "@/i18n/config";
import { formatDate, formatSessionTime } from "@/lib/dates";
import { durationMinutes, formatClock, localParts } from "@/lib/schedule";
import { requireStaff } from "@/server/auth/session";
import { getSession } from "@/server/queries/sessions";

/** The current moment, read outside render so the page stays pure. */
async function nowMs(): Promise<number> {
  return new Date().getTime();
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = await getSession(id);
  return { title: r ? sessionWho(r.session) : "" };
}

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const r = await getSession(id);
  if (!r || !r.session.id || !r.session.starts_at || !r.session.ends_at) notFound();
  const { session: s, participants } = r;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const local = localParts(s.starts_at!);
  const started = new Date(s.starts_at!).getTime() <= (await nowMs());
  const status = s.status ?? "scheduled";
  const backHref = `/sessions?view=week&date=${local.date}`;
  const ownerHref = s.group_id ? `/courses/groups/${s.group_id}` : s.student_id ? `/students/${s.student_id}?tab=sessions` : null;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        {t("sessions.backToCalendar")}
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-[30px] leading-[1.15] font-semibold sm:text-[36px]">
            {ownerHref ? (
              <Link href={ownerHref} className="hover:underline">
                <bdi>{s.title || sessionWho(s)}</bdi>
              </Link>
            ) : (
              <bdi>{s.title || sessionWho(s)}</bdi>
            )}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <StatusBadge tone={sessionStatusTone[status]}>{t(`enums.sessionStatus.${status}`)}</StatusBadge>
            <span>{t(`enums.sessionType.${s.session_type ?? "lesson"}`)}</span>
            {s.session_type !== "assessment" && <span dir="auto">{sessionCategory(s, locale)}</span>}
            {s.group_level && <LevelBadge level={s.group_level} />}
            <SessionSyncStatus sessionId={s.id!} cancelled={status === "cancelled"} />
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {status === "scheduled" && (
            <RescheduleDialog
              sessionId={s.id!}
              date={local.date}
              startTime={local.time}
              duration={durationMinutes(s.starts_at!, s.ends_at!)}
            />
          )}
          <StatusControls sessionId={s.id!} status={status} started={started} />
        </div>
      </div>

      <section className="grid gap-5 rounded-lg border bg-card p-5 sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">{t("sessions.fields.date")}</p>
          <p className="mt-1 text-sm font-medium">{formatSessionTime(s.starts_at!, locale).day} · {formatDate(local.date, locale, "long")}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("sessions.fields.time")}</p>
          <p className="mt-1 text-sm font-medium tabular-nums" dir="ltr">
            {formatClock(s.starts_at!, locale)}–{formatClock(s.ends_at!, locale)}
          </p>
          <p className="text-xs text-muted-foreground">{t("sessions.minutes", { count: durationMinutes(s.starts_at!, s.ends_at!) })}</p>
        </div>
        <div className="space-y-1 text-sm">
          {s.recurring_schedule_id && (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <Repeat className="size-3.5" aria-hidden />
              {s.is_exception ? t("sessions.fromWeeklyChanged") : t("sessions.fromWeekly")}
            </p>
          )}
          {s.previous_starts_at && (
            <p className="text-muted-foreground">
              {t("sessions.previously", {
                when: `${formatSessionTime(s.previous_starts_at, locale).day} ${formatClock(s.previous_starts_at, locale)}`,
              })}
            </p>
          )}
          {s.status_reason && (
            <p className="text-muted-foreground">
              {t("sessions.fields.reason")}:{" "}
              <bdi>{t.has(`sessions.systemReason.${s.status_reason}`) ? t(`sessions.systemReason.${s.status_reason}`) : s.status_reason}</bdi>
            </p>
          )}
        </div>
      </section>

      <section className="rounded-lg border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="panel-title text-[15px] leading-[22px] font-semibold">{t("sessions.detailsTitle")}</h2>
          <DetailsDialog
            sessionId={s.id!}
            values={{ title: s.title, location: s.location, meeting_url: s.meeting_url, notes: s.notes }}
          />
        </div>
        <dl className="mt-2 space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" aria-hidden />
            <dt className="sr-only">{t("sessions.fields.location")}</dt>
            <dd dir="auto">{s.location || <span className="text-muted-foreground">{t("common.notSet")}</span>}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Video className="size-4 text-muted-foreground" aria-hidden />
            <dt className="sr-only">{t("sessions.fields.meetingUrl")}</dt>
            <dd>
              {s.meeting_url ? (
                <a href={s.meeting_url} target="_blank" rel="noreferrer" className="text-primary hover:underline" dir="ltr">
                  {s.meeting_url}
                </a>
              ) : (
                <span className="text-muted-foreground">{t("common.notSet")}</span>
              )}
            </dd>
          </div>
          {s.notes && <dd className="whitespace-pre-line pt-1" dir="auto">{s.notes}</dd>}
        </dl>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold">{t("sessions.attendance.title")}</h2>
          <p className="text-sm text-muted-foreground">
            {status === "cancelled" ? t("sessions.attendance.cancelledHint") : t("sessions.attendance.hint")}
          </p>
        </div>
        {participants.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-card p-4 text-sm text-muted-foreground">{t("sessions.attendance.none")}</p>
        ) : (
          <AttendanceForm
            sessionId={s.id!}
            disabled={status === "cancelled"}
            rows={participants.map((p) => ({
              id: p.id,
              student_id: p.student_id,
              student_name: p.student_name,
              attendance: p.attendance,
              attendance_note: p.attendance_note,
            }))}
          />
        )}
        {participants.length > 0 && (
          <ul className="flex flex-wrap gap-3 text-xs">
            {participants
              .filter((p) => p.student_id)
              .map((p) => (
                <li key={p.id}>
                  <Link href={`/students/${p.student_id}?tab=sessions`} className="text-muted-foreground hover:text-foreground hover:underline" dir="auto">
                    {p.student_name}
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </section>

    </div>
  );
}
