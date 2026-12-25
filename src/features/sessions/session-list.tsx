import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LevelBadge, StatusBadge } from "@/components/data/status-badge";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { formatClock, localParts } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import type { SessionRow } from "@/server/queries/sessions";
import { sessionCategory, sessionColor, sessionStatusTone, sessionWho } from "./session-meta";

/** Sessions grouped by local date, newest group order as given. Each row opens the session. */
export async function SessionList({ sessions, showWho = true }: { sessions: SessionRow[]; showWho?: boolean }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const byDate = new Map<string, SessionRow[]>();
  for (const s of sessions) {
    const d = localParts(s.starts_at!).date;
    byDate.set(d, [...(byDate.get(d) ?? []), s]);
  }
  return (
    <div className="space-y-4">
      {[...byDate.entries()].map(([date, rows]) => (
        <section key={date} aria-label={formatDate(date, locale, "long")}>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">
            {new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { weekday: "long", timeZone: "UTC" }).format(
              new Date(`${date}T00:00:00Z`),
            )}{" "}
            · {formatDate(date, locale, "long")}
          </h3>
          <ul className="divide-y rounded-lg border bg-card">
            {rows.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/sessions/${s.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm transition-colors hover:bg-muted/50"
                >
                  <span className={cn("w-28 border-s-2 ps-2 tabular-nums", sessionColor(s))} dir="ltr">
                    {formatClock(s.starts_at!, locale)}–{formatClock(s.ends_at!, locale)}
                  </span>
                  {showWho && (
                    <span className="min-w-40 font-medium" dir="auto">
                      {sessionWho(s)}
                    </span>
                  )}
                  {s.group_level && <LevelBadge level={s.group_level} />}
                  <span className="text-muted-foreground" dir="auto">
                    {s.session_type === "assessment" ? t("enums.sessionType.assessment") : sessionCategory(s, locale)}
                    {s.session_type === "makeup" && ` · ${t("enums.sessionType.makeup")}`}
                  </span>
                  <span className="ms-auto flex items-center gap-3">
                    {s.status === "completed" && (s.participant_count ?? 0) > 0 && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {t("sessions.attendedOf", { attended: s.attended_count ?? 0, total: s.participant_count ?? 0 })}
                      </span>
                    )}
                    {s.previous_starts_at && s.status === "scheduled" && (
                      <StatusBadge tone="info">{t("sessions.moved")}</StatusBadge>
                    )}
                    <StatusBadge tone={sessionStatusTone[s.status ?? "scheduled"]}>{t(`enums.sessionStatus.${s.status}`)}</StatusBadge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
