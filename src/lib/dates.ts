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
