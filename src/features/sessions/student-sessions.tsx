import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CalendarDays, ClipboardCheck, Plus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { Button } from "@/components/ui/button";
import { sessionsAround } from "@/server/queries/sessions";
import { SessionList } from "./session-list";

/** Student profile tab: upcoming and recent sessions, and where to set the weekly times. */
export async function StudentSessions({
  studentId,
  archived,
  individualEnrollments,
}: {
  studentId: string;
  archived: boolean;
  individualEnrollments: { id: string; label: string }[];
}) {
  const t = await getTranslations();
  const { upcoming, past } = await sessionsAround({ studentId });
  return (
    <div className="space-y-5">
      {!archived && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" asChild>
            <Link href={`/sessions/new?student=${studentId}&type=assessment`}>
              <ClipboardCheck aria-hidden />
              {t("sessions.bookAssessment")}
            </Link>
          </Button>
          {individualEnrollments.length > 0 && (
            <Button size="sm" variant="outline" asChild>
              <Link href={`/sessions/new?enrollment=${individualEnrollments[0].id}`}>
                <Plus aria-hidden />
                {t("sessions.addOneOff")}
              </Link>
            </Button>
          )}
          {individualEnrollments.map((e) => (
            <Button key={e.id} size="sm" variant="ghost" asChild>
              <Link href={`/courses/enrollments/${e.id}/edit`}>
                <CalendarDays aria-hidden />
                {t("sessions.schedule.manageFor", { name: e.label })}
              </Link>
            </Button>
          ))}
        </div>
      )}
      <section className="space-y-3">
        <h2 className="text-[22px] leading-7 font-semibold">{t("sessions.upcoming")}</h2>
        {upcoming.length === 0 ? (
          <EmptyState compact icon={CalendarDays} title={t("sessions.noneUpcoming")} description={t("sessions.noneUpcomingHint")} />
        ) : (
          <SessionList sessions={upcoming} />
        )}
      </section>
      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[22px] leading-7 font-semibold">{t("sessions.recent")}</h2>
          <SessionList sessions={past} />
        </section>
      )}
    </div>
  );
}
