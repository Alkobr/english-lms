import { intlLocaleOf, type Locale } from "@/i18n/config";
import { BUSINESS_TIME_ZONE, businessToday } from "@/lib/dates";

/**
 * Calendar maths on plain "YYYY-MM-DD" dates. Everything is done in UTC on purpose, so a
 * calendar date never shifts with the browser's or server's own time zone.
 */

export const CALENDAR_VIEWS = ["week", "day", "month", "list"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

const DAY_MS = 86_400_000;

function toUtc(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return fromUtc(new Date(toUtc(iso).getTime() + days * DAY_MS));
}

export function addMonths(iso: string, months: number): string {
  const d = toUtc(iso);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return fromUtc(target);
}

/** 0 = Sunday … 6 = Saturday, the same numbering the database uses. */
export function weekdayOf(iso: string): number {
  return toUtc(iso).getUTCDay();
}

/** Arabic calendars start the week on Saturday; the English (UK) one on Monday. */
export function firstDayOfWeek(locale: Locale): number {
  return locale === "ar" ? 6 : 1;
}

export function weekStartOf(iso: string, locale: Locale): string {
  const offset = (weekdayOf(iso) - firstDayOfWeek(locale) + 7) % 7;
  return addDays(iso, -offset);
}

export function weekDays(iso: string, locale: Locale): string[] {
  const start = weekStartOf(iso, locale);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Whole weeks covering the month of `iso`, each starting on the locale's first weekday. */
export function monthGrid(iso: string, locale: Locale): string[][] {
  const first = `${iso.slice(0, 7)}-01`;
  const last = addDays(addMonths(first, 1), -1);
  const weeks: string[][] = [];
  for (let start = weekStartOf(first, locale); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }
  return weeks;
}

/** Days shown by a view, as [from, to) calendar dates. The list view shows four weeks ahead. */
export function viewRange(view: CalendarView, anchor: string, locale: Locale): { from: string; to: string } {
  switch (view) {
    case "day":
      return { from: anchor, to: addDays(anchor, 1) };
    case "week": {
      const from = weekStartOf(anchor, locale);
      return { from, to: addDays(from, 7) };
    }
    case "month": {
      const weeks = monthGrid(anchor, locale);
      return { from: weeks[0][0], to: addDays(weeks[weeks.length - 1][6], 1) };
    }
    case "list":
      return { from: anchor, to: addDays(anchor, 28) };
  }
}

/** Where the "previous" and "next" buttons of a view lead. */
export function stepAnchor(view: CalendarView, anchor: string, direction: 1 | -1): string {
  switch (view) {
    case "day":
      return addDays(anchor, direction);
    case "week":
      return addDays(anchor, 7 * direction);
    case "month":
      return addMonths(`${anchor.slice(0, 7)}-01`, direction);
    case "list":
      return addDays(anchor, 28 * direction);
  }
}

/**
 * UTC instants that safely cover the business-time-zone days [from, to). Palestine is
 * UTC+2 or +3, so a one-day margin on each side is enough; callers filter by local date.
 */
export function queryWindow(from: string, to: string): { gte: string; lt: string } {
  return { gte: `${addDays(from, -1)}T00:00:00Z`, lt: `${addDays(to, 1)}T00:00:00Z` };
}

/** Local wall-clock parts of an instant in the business time zone. */
export function localParts(value: string | Date): { date: string; time: string; minutes: number } {
  const d = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return {
    date: businessToday(d),
    time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    minutes: hour * 60 + minute,
  };
}

/** "16:30" with Western digits in both languages. */
export function formatClock(value: string | Date, locale: Locale): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(intlLocaleOf(locale), {
    timeZone: BUSINESS_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
}

/** A wall-clock "HH:MM[:SS]" from the database, shown as "16:30". */
export function formatTimeOfDay(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : "";
}

/** Weekday name for a 0–6 number (0 = Sunday). 2023-01-01 was a Sunday. */
export function weekdayName(weekday: number, locale: Locale, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat(intlLocaleOf(locale), { weekday: style, timeZone: "UTC" }).format(
    new Date(Date.UTC(2023, 0, 1 + weekday)),
  );
}

/** Weekday numbers in the order the locale's week runs. */
export function orderedWeekdays(locale: Locale): number[] {
  const first = firstDayOfWeek(locale);
  return Array.from({ length: 7 }, (_, i) => (first + i) % 7);
}

/** Heading for a view, e.g. "21 – 27 Dec 2026" or "December 2026". */
export function rangeLabel(view: CalendarView, anchor: string, locale: Locale): string {
  const intl = intlLocaleOf(locale);
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intl, { ...opts, timeZone: "UTC" }).format(toUtc(iso));
  if (view === "day") return fmt(anchor, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  if (view === "month") return fmt(anchor, { month: "long", year: "numeric" });
  const { from, to } = viewRange(view, anchor, locale);
  const end = addDays(to, -1);
  return new Intl.DateTimeFormat(intl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).formatRange(
    toUtc(from),
    toUtc(end),
  );
}

/** Minutes between two instants. */
export function durationMinutes(startsAt: string, endsAt: string): number {
  return Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60_000);
}

export const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Earliest start time that can still be booked on `date`: the next quarter hour from now when the
 * date is today, "24:00" (nothing) for a past date, and no limit for future dates.
 */
export function minStartTime(date: string, now: Date = new Date()): string | undefined {
  const local = localParts(now);
  if (date > local.date) return undefined;
  if (date < local.date) return "24:00";
  const next = Math.ceil((local.minutes + 1) / 15) * 15;
  if (next >= 24 * 60) return "24:00";
  return `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
}

/** True when a local date + time is already in the past (or right now). */
export function isPastLocal(date: string, time: string, now: Date = new Date()): boolean {
  const local = localParts(now);
  return date < local.date || (date === local.date && time <= local.time);
}

/** A booked stretch of one day, in minutes from local midnight. */
export type BusySpan = { start: number; end: number; label: string };

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** The first booked session that a start time of this length would overlap, if any. Touching ends are fine. */
export function overlapAt(start: string, durationMinutes: number, busy: BusySpan[]): BusySpan | undefined {
  if (!TIME_OF_DAY.test(start)) return undefined;
  const s = toMinutes(start);
  const e = s + Math.max(durationMinutes, 1);
  return busy.find((b) => s < b.end && e > b.start);
}

/** "HH:MM" for minutes from midnight (24:00 for the end of the day). */
export function minutesToClock(m: number): string {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
