import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarCheck2, TriangleAlert } from "lucide-react";
import { StatusBadge } from "@/components/data/status-badge";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatSessionTime } from "@/lib/dates";
import { formatClock } from "@/lib/schedule";
import { createAdminClient } from "@/lib/supabase/admin";
import { missingGoogleSettings } from "@/server/google/env";
import { ConflictButtons, DisconnectButton, RetryButton, SyncNowButton } from "./sync-buttons";

const RESULT_TONE: Record<string, "success" | "danger" | "warning"> = {
  connected: "success",
  denied: "warning",
  invalidState: "danger",
  missingScopes: "warning",
  noRefreshToken: "warning",
  failed: "danger",
  notConfigured: "warning",
};

/** Settings section: connection, last sync, waiting and failed changes, conflicts. */
export async function CalendarSyncPanel({ result }: { result?: string }) {
  const t = await getTranslations("calendarSync");
  const locale = (await getLocale()) as Locale;
  const missing = missingGoogleSettings();

  const heading = (
    <div className="space-y-1">
      <h2 id="calendar-heading" className="panel-title flex items-center gap-2 text-[15px] leading-[22px] font-semibold">
        <CalendarCheck2 className="size-4 text-primary" aria-hidden />
        {t("title")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("description")}</p>
    </div>
  );
  const banner = result && RESULT_TONE[result] && (
    <p role="status" className="rounded-md border bg-muted/50 px-3 py-2 text-sm">
      <StatusBadge tone={RESULT_TONE[result]}>{t(`result.${result}`)}</StatusBadge>
    </p>
  );

  if (missing.length > 0) {
    return (
      <section id="calendar" className="space-y-3 rounded-lg border bg-card p-5 lg:col-span-2" aria-labelledby="calendar-heading">
        {heading}
        {banner}
        <p className="text-sm">{t("notConfigured")}</p>
        <ul className="list-inside list-disc text-sm text-muted-foreground" dir="ltr">
          {missing.map((m) => (
            <li key={m}><code>{m}</code></li>
          ))}
        </ul>
      </section>
    );
  }

  const admin = createAdminClient();
  const { data: conn } = await admin
    .from("google_calendar_connections")
    .select("id, google_account_email, calendar_id, status, last_incremental_sync_at, last_full_sync_at, channel_expires_at")
    .in("status", ["active", "needs_reauth"])
    .order("created_at")
    .limit(1)
    .maybeSingle();

  if (!conn) {
    return (
      <section id="calendar" className="space-y-3 rounded-lg border bg-card p-5 lg:col-span-2" aria-labelledby="calendar-heading">
        {heading}
        {banner}
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>{t("explain.i1")}</li>
          <li>{t("explain.i2")}</li>
          <li>{t("explain.i3")}</li>
        </ul>
        <Button asChild>
          <a href="/api/google/oauth/start">{t("connect")}</a>
        </Button>
      </section>
    );
  }

  const [queued, failedJobs, conflicts] = await Promise.all([
    admin.from("calendar_sync_jobs").select("id", { count: "exact", head: true }).in("status", ["queued", "running"]),
    admin
      .from("calendar_sync_jobs")
      .select("id, session_id, status, last_error, attempts, next_attempt_at")
      .in("status", ["failed", "dead"])
      .order("updated_at", { ascending: false })
      .limit(10),
    admin
      .from("calendar_conflicts")
      .select("id, kind, google_snapshot, app_snapshot, created_at, calendar_event_mappings(session_id)")
      .is("resolved_at", null)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const failed = failedJobs.data ?? [];
  const open = conflicts.data ?? [];
  const sessionIds = [
    ...failed.map((f) => f.session_id),
    ...open.map((c) => (c.calendar_event_mappings as { session_id: string } | null)?.session_id).filter((x): x is string => Boolean(x)),
  ];
  const { data: sessions } = sessionIds.length
    ? await admin.from("session_list").select("id, starts_at, student_name, group_code, group_name").in("id", sessionIds)
    : { data: [] };
  const byId = new Map((sessions ?? []).map((s) => [s.id, s]));
  const label = (id: string | undefined | null) => {
    const s = id ? byId.get(id) : undefined;
    if (!s?.starts_at) return t("unknownSession");
    const when = formatSessionTime(s.starts_at, locale);
    return `${when.day} ${formatClock(s.starts_at, locale)} · ${s.group_code ? `${s.group_code} ${s.group_name ?? ""}` : (s.student_name ?? "")}`;
  };
  const lastSync = conn.last_incremental_sync_at
    ? `${formatSessionTime(conn.last_incremental_sync_at, locale).day} ${formatClock(conn.last_incremental_sync_at, locale)}`
    : t("never");

  return (
    <section id="calendar" className="space-y-4 rounded-lg border bg-card p-5 lg:col-span-2" aria-labelledby="calendar-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {heading}
        <div className="flex flex-wrap gap-2">
          {conn.status === "active" ? <SyncNowButton /> : (
            <Button size="sm" asChild><a href="/api/google/oauth/start">{t("reconnect")}</a></Button>
          )}
          <DisconnectButton />
        </div>
      </div>
      {banner}
      {conn.status === "needs_reauth" && (
        <p role="alert" className="flex items-center gap-2 rounded-md bg-warning-soft px-3 py-2 text-sm">
          <TriangleAlert className="size-4 text-warning" aria-hidden />
          {t("needsReauth")}
        </p>
      )}
      <dl className="grid gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">{t("account")}</dt>
          <dd className="mt-1 font-medium" dir="ltr">{conn.google_account_email}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("calendar")}</dt>
          <dd className="mt-1 font-medium">{t("calendarName")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("lastSync")}</dt>
          <dd className="mt-1 font-medium tabular-nums">{lastSync}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("waiting")}</dt>
          <dd className="mt-1 font-medium tabular-nums">{queued.count ?? 0}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">{conn.channel_expires_at ? t("liveUpdates") : t("pollingOnly")}</p>

      {failed.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{t("failedTitle", { count: failed.length })}</h3>
            <RetryButton />
          </div>
          <ul className="divide-y rounded-md border text-sm">
            {failed.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <Link href={`/sessions/${f.session_id}`} className="hover:underline"><bdi>{label(f.session_id)}</bdi></Link>
                <span className="ms-auto text-xs text-muted-foreground" dir="ltr">{f.last_error}</span>
                <StatusBadge tone={f.status === "dead" ? "danger" : "warning"}>{t(`jobStatus.${f.status}`)}</StatusBadge>
              </li>
            ))}
          </ul>
        </div>
      )}

      {open.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">{t("conflictsTitle", { count: open.length })}</h3>
          <ul className="divide-y rounded-md border text-sm">
            {open.map((c) => {
              const sessionId = (c.calendar_event_mappings as { session_id: string } | null)?.session_id;
              const g = c.google_snapshot as { summary?: string; start?: { dateTime?: string } } | null;
              const canUseGoogleTime = (c.kind === "both_changed" || c.kind === "locked_session_changed") && Boolean(g?.start?.dateTime);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium">{t(`conflictKind.${c.kind}`)}</p>
                    <p className="text-xs text-muted-foreground">
                      {sessionId ? (
                        <Link href={`/sessions/${sessionId}`} className="hover:underline"><bdi>{label(sessionId)}</bdi></Link>
                      ) : (
                        <bdi>{g?.summary ?? ""}</bdi>
                      )}
                      {g?.start?.dateTime && c.kind !== "unlinked_event" && (
                        <> · {t("googleHad", { when: `${formatSessionTime(g.start.dateTime, locale).day} ${formatClock(g.start.dateTime, locale)}` })}</>
                      )}
                    </p>
                  </div>
                  <span className="ms-auto">
                    <ConflictButtons id={c.id} canUseGoogleTime={canUseGoogleTime} />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
