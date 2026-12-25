import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { intlLocaleOf } from "@/i18n/config";
import { businessToday } from "@/lib/dates";
import { formatClock, localParts, monthGrid } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import type { SessionRow } from "@/server/queries/sessions";
import { sessionColor, sessionWho } from "./session-meta";

const HOUR_PX = 52;

type Placed = { s: SessionRow; top: number; height: number; lane: number; lanes: number };

/** Side-by-side lanes for sessions that overlap on the same day. */
function placeDay(sessions: SessionRow[], startHour: number): Placed[] {
  const items = sessions
    .map((s) => {
      const a = localParts(s.starts_at!).minutes;
      const len = Math.max(15, Math.round((new Date(s.ends_at!).getTime() - new Date(s.starts_at!).getTime()) / 60_000));
      return { s, start: a, end: a + len };
    })
    .sort((x, y) => x.start - y.start || y.end - x.end);
  const placed: Placed[] = [];
  let cluster: (typeof items[number] & { lane: number })[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    for (const c of cluster) {
      placed.push({
        s: c.s,
        top: ((c.start - startHour * 60) / 60) * HOUR_PX,
        height: Math.max(22, ((c.end - c.start) / 60) * HOUR_PX - 2),
        lane: c.lane,
        lanes,
      });
    }
    cluster = [];
  };
  for (const it of items) {
    if (it.start >= clusterEnd && cluster.length) flush();
    const used = new Set(cluster.filter((c) => c.end > it.start).map((c) => c.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    cluster.push({ ...it, lane });
    clusterEnd = Math.max(clusterEnd, it.end);
  }
  if (cluster.length) flush();
  return placed;
}

function hoursFor(sessions: SessionRow[]): [number, number] {
  let first = 8;
  let last = 21;
  for (const s of sessions) {
    const a = localParts(s.starts_at!).minutes;
    const b = localParts(s.ends_at!).minutes || 24 * 60;
    first = Math.min(first, Math.floor(a / 60));
    last = Math.max(last, Math.ceil(b / 60));
  }
  return [first, Math.min(24, Math.max(last, first + 1))];
}

/** Week or day time grid. Columns follow the reading direction; the week starts on the locale's first day. */
export async function TimeGrid({ days, sessions }: { days: string[]; sessions: SessionRow[] }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const today = businessToday();
  const [startHour, endHour] = hoursFor(sessions);
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const byDay = new Map(days.map((d) => [d, [] as SessionRow[]]));
  for (const s of sessions) byDay.get(localParts(s.starts_at!).date)?.push(s);
  const intl = intlLocaleOf(locale);
  const dayLabel = (d: string) => {
    const date = new Date(`${d}T00:00:00Z`);
    return {
      weekday: new Intl.DateTimeFormat(intl, { weekday: days.length > 1 ? "short" : "long", timeZone: "UTC" }).format(date),
      day: new Intl.DateTimeFormat(intl, { day: "numeric", timeZone: "UTC" }).format(date),
    };
  };
  const cols = { gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(${days.length > 1 ? "6.5rem" : "0"}, 1fr))` };

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <div className="min-w-fit">
        <div className="sticky top-0 z-10 grid border-b bg-card" style={cols}>
          <div />
          {days.map((d) => {
            const l = dayLabel(d);
            const isToday = d === today;
            return (
              <Link
                key={d}
                href={`/sessions?view=day&date=${d}`}
                className="flex flex-col items-center gap-0.5 border-s py-2 text-xs text-muted-foreground hover:bg-muted/50"
                aria-current={isToday ? "date" : undefined}
              >
                <span>{l.weekday}</span>
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full text-sm font-semibold text-foreground tabular-nums",
                    isToday && "bg-primary text-primary-foreground",
                  )}
                >
                  {l.day}
                </span>
              </Link>
            );
          })}
        </div>
        <div className="grid" style={cols}>
          <div className="relative" aria-hidden>
            {hours.map((h) => (
              <div key={h} className="relative text-end text-[11px] text-muted-foreground tabular-nums" style={{ height: HOUR_PX }}>
                <span className="absolute -top-2 end-2" dir="ltr">{`${String(h).padStart(2, "0")}:00`}</span>
              </div>
            ))}
          </div>
          {days.map((d) => (
            <div key={d} className={cn("relative border-s", d === today && "bg-accent/30")} style={{ height: hours.length * HOUR_PX }}>
              {hours.map((h) => (
                <div key={h} className="border-t border-dashed border-border/70" style={{ height: HOUR_PX }} />
              ))}
              <ul aria-label={dayLabel(d).weekday}>
                {placeDay(byDay.get(d) ?? [], startHour).map(({ s, top, height, lane, lanes }) => (
                  <li
                    key={s.id}
                    className="absolute px-0.5"
                    style={{ top, height, insetInlineStart: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%` }}
                  >
                    <Link
                      href={`/sessions/${s.id}`}
                      className={cn(
                        "flex h-full flex-col overflow-hidden rounded-md border-s-[3px] px-1.5 py-1 text-[11px] leading-tight shadow-[0_1px_0_oklch(0_0_0/0.04)] transition hover:brightness-95",
                        sessionColor(s),
                      )}
                    >
                      <span className="tabular-nums text-muted-foreground" dir="ltr">
                        {formatClock(s.starts_at!, locale)}
                      </span>
                      <span className="truncate font-medium" dir="auto">
                        {s.session_type === "assessment" ? `${t("enums.sessionType.assessment")} · ` : ""}
                        {sessionWho(s)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Month overview: up to three sessions a day, the rest behind a link to that day. */
export async function MonthGrid({ anchor, sessions }: { anchor: string; sessions: SessionRow[] }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const today = businessToday();
  const weeks = monthGrid(anchor, locale);
  const month = anchor.slice(0, 7);
  const byDay = new Map<string, SessionRow[]>();
  for (const s of sessions) {
    const d = localParts(s.starts_at!).date;
    byDay.set(d, [...(byDay.get(d) ?? []), s]);
  }
  const intl = intlLocaleOf(locale);
  const weekdayHead = weeks[0].map((d) =>
    new Intl.DateTimeFormat(intl, { weekday: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`)),
  );

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[44rem] table-fixed border-collapse text-xs">
        <thead>
          <tr>
            {weekdayHead.map((w) => (
              <th key={w} scope="col" className="border-b py-2 font-medium text-muted-foreground">
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((d) => {
                const list = byDay.get(d) ?? [];
                const shown = list.slice(0, 3);
                return (
                  <td key={d} className={cn("h-28 border-s border-b p-1 align-top first:border-s-0", d.slice(0, 7) !== month && "bg-muted/40")}>
                    <Link
                      href={`/sessions?view=day&date=${d}`}
                      className={cn(
                        "mb-1 grid size-6 place-items-center rounded-full text-[12px] tabular-nums hover:bg-muted",
                        d === today && "bg-primary text-primary-foreground hover:bg-primary",
                        d.slice(0, 7) !== month && "text-muted-foreground",
                      )}
                      aria-current={d === today ? "date" : undefined}
                    >
                      {Number(d.slice(8))}
                    </Link>
                    <ul className="space-y-0.5">
                      {shown.map((s) => (
                        <li key={s.id}>
                          <Link
                            href={`/sessions/${s.id}`}
                            className={cn("flex gap-1 truncate rounded-sm border-s-2 px-1 py-0.5 hover:brightness-95", sessionColor(s))}
                          >
                            <span className="tabular-nums" dir="ltr">{formatClock(s.starts_at!, locale)}</span>
                            <span className="truncate" dir="auto">{sessionWho(s)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {list.length > shown.length && (
                      <Link href={`/sessions?view=day&date=${d}`} className="mt-0.5 block px-1 text-muted-foreground hover:underline">
                        {t("sessions.calendar.more", { count: list.length - shown.length })}
                      </Link>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
