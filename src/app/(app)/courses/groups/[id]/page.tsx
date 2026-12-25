import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Pencil, Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { LevelBadge, StatusBadge, statusTone, type Tone } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { SchedulePanel } from "@/features/sessions/schedule-panel";
import { SessionList } from "@/features/sessions/session-list";
import { AddMemberDialog, EndMembershipDialog } from "@/features/groups/membership-dialogs";
import type { Locale } from "@/i18n/config";
import { businessToday, formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { getGroup, groupMembers, groupSuggestions } from "@/server/queries/groups";
import { defaultSessionMinutes, sessionsAround } from "@/server/queries/sessions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const g = await getGroup(id);
  return { title: g?.name ?? "" };
}

const matchTone: Record<string, Tone> = { same: "success", adjacent: "info", unknown: "neutral", far: "warning" };

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const g = await getGroup(id);
  if (!g || !g.id || !g.category_id) notFound();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const today = businessToday();
  const [members, suggestions, sessions, defaultDuration] = await Promise.all([
    groupMembers(id),
    g.status === "closed" ? Promise.resolve([]) : groupSuggestions({ category_id: g.category_id, cefr_level: g.cefr_level }),
    sessionsAround({ groupId: id }),
    defaultSessionMinutes(),
  ]);
  const current = members.filter((m) => !m.left_on || m.left_on >= today);
  const past = members.filter((m) => m.left_on && m.left_on < today);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={`${g.code} · ${g.name}`}
        description={localizedName({ name_en: g.category_name_en, name_ar: g.category_name_ar }, locale)}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href={`/courses/groups/${g.id}/edit`}>
              <Pencil aria-hidden />
              {t("actions.edit")}
            </Link>
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-6 rounded-lg border bg-card p-5 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">{t("groups.fields.cefrLevel")}</p>
          <p className="mt-1"><LevelBadge level={g.cefr_level} /></p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("groups.fields.status")}</p>
          <p className="mt-1">{g.status && <StatusBadge tone={statusTone[g.status] ?? "neutral"}>{t(`enums.groupStatus.${g.status}`)}</StatusBadge>}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("groups.fields.createdOn")}</p>
          <p className="mt-1 tabular-nums">{formatDate(g.created_on, locale)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("groups.columns.members")}</p>
          <p className="mt-1 tabular-nums">{g.current_members ?? 0}</p>
        </div>
      </div>
      {g.objectives && (
        <section className="rounded-lg border bg-card p-5">
          <h2 className="panel-title text-[15px] leading-[22px] font-semibold">{t("groups.fields.objectives")}</h2>
          <p className="mt-2 text-sm whitespace-pre-line" dir="auto">{g.objectives}</p>
        </section>
      )}
      <SchedulePanel
        groupId={g.id}
        defaultDuration={defaultDuration}
        canAdd={g.status !== "closed"}
        inactiveHint={g.status === "forming" ? t("sessions.schedule.groupForming") : g.status === "closed" ? t("sessions.schedule.groupClosed") : undefined}
      />

      <section className="space-y-3">
        <h2 className="text-[22px] leading-7 font-semibold">{t("groups.members")}</h2>
        {current.length === 0 ? (
          <EmptyState title={t("groups.membersEmpty")} />
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {current.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                <Link href={`/students/${m.enrollment?.student_id}`} className="font-medium hover:underline" dir="auto">
                  {m.enrollment?.student_name}
                </Link>
                <LevelBadge level={m.enrollment?.student_level} />
                <span className="text-muted-foreground tabular-nums">
                  {t("groups.joined", { date: formatDate(m.joined_on, locale) })}
                  {m.left_on && ` · ${t("groups.left", { date: formatDate(m.left_on, locale) })}`}
                </span>
                {!m.left_on && (
                  <span className="ms-auto">
                    <EndMembershipDialog membershipId={m.id} studentName={m.enrollment?.student_name ?? ""} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {g.status !== "closed" && (
        <section className="space-y-3">
          <div>
            <h2 className="text-[22px] leading-7 font-semibold">{t("groups.suggestions")}</h2>
            <p className="text-sm text-muted-foreground">{t("groups.suggestionsHint")}</p>
          </div>
          {suggestions.length === 0 ? (
            <EmptyState title={t("groups.noSuggestions")} />
          ) : (
            <ul className="divide-y rounded-lg border bg-card">
              {suggestions.map((s) => (
                <li key={s.enrollment_id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                  <Link href={`/students/${s.student_id}`} className="font-medium hover:underline" dir="auto">
                    {s.student_name}
                  </Link>
                  <LevelBadge level={s.student_level} />
                  <StatusBadge tone={matchTone[s.match]}>{t(`groups.match.${s.match}`)}</StatusBadge>
                  <StatusBadge tone={statusTone[s.status] ?? "neutral"}>{t(`enums.enrollmentStatus.${s.status}`)}</StatusBadge>
                  <span className="ms-auto">
                    <AddMemberDialog groupId={g.id!} enrollmentId={s.enrollment_id} studentName={s.student_name} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[22px] leading-7 font-semibold">{t("sessions.upcoming")}</h2>
          {g.status !== "closed" && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/sessions/new?group=${g.id}`}>
                <Plus aria-hidden />
                {t("sessions.addOneOff")}
              </Link>
            </Button>
          )}
        </div>
        {sessions.upcoming.length === 0 ? (
          <EmptyState compact title={t("sessions.noneUpcoming")} />
        ) : (
          <SessionList sessions={sessions.upcoming} showWho={false} />
        )}
        {sessions.past.length > 0 && (
          <details className="rounded-lg border bg-card p-4">
            <summary className="cursor-pointer text-sm font-medium">{t("sessions.past", { count: sessions.past.length })}</summary>
            <div className="mt-3">
              <SessionList sessions={sessions.past} showWho={false} />
            </div>
          </details>
        )}
      </section>

      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[22px] leading-7 font-semibold">{t("groups.pastMembers")}</h2>
          <ul className="divide-y rounded-lg border bg-card">
            {past.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 p-3 text-sm text-muted-foreground">
                <Link href={`/students/${m.enrollment?.student_id}`} className="font-medium text-foreground hover:underline" dir="auto">
                  {m.enrollment?.student_name}
                </Link>
                <span className="tabular-nums">
                  {t("groups.joined", { date: formatDate(m.joined_on, locale) })} · {t("groups.left", { date: formatDate(m.left_on, locale) })}
                </span>
                {m.leave_reason && <span dir="auto">· {m.leave_reason}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
