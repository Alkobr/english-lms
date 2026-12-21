import { intlLocaleOf, type Locale } from "@/i18n/config";

export const BUSINESS_TIME_ZONE = "Asia/Hebron";

/** Today's date (YYYY-MM-DD) in the business time zone. */
export function businessToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Formats a calendar date (YYYY-MM-DD) without shifting it across time zones. */
export function formatDate(value: string | null | undefined, locale: Locale, style: "medium" | "long" = "medium"): string {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: style, timeZone: "UTC" }).format(date);
}

/** Whole years between a birth date and today. */
export function ageFrom(dateOfBirth: string | null | undefined, today = businessToday()): number | null {
  if (!dateOfBirth) return null;
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age >= 0 ? age : null;
}

/** Part of the day in the business time zone, for greetings. */
export function partOfDay(now: Date = new Date()): "morning" | "afternoon" | "evening" {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: BUSINESS_TIME_ZONE, hour: "2-digit", hour12: false }).format(now));
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

/** Parse a YYYY-MM-DD string as a local calendar date (no time-zone shift). */
export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Format a local calendar date as YYYY-MM-DD. */
export function dateToIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A moment (timestamptz) as weekday, date and time in the business time zone, e.g. "Mon 21 Dec, 16:30". */
export function formatSessionTime(value: string, locale: Locale): { day: string; time: string } {
  const date = new Date(value);
  const intl = intlLocaleOf(locale);
  const day = new Intl.DateTimeFormat(intl, { timeZone: BUSINESS_TIME_ZONE, weekday: "short", day: "numeric", month: "short" }).format(date);
  const time = new Intl.DateTimeFormat(intl, { timeZone: BUSINESS_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
  return { day, time };
}

/** The business-time-zone calendar date (YYYY-MM-DD) of a timestamptz. */
export function businessDateOf(value: string): string {
  return businessToday(new Date(value));
}
