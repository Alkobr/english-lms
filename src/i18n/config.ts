export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "ar";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

// Western digits in both languages (decision D3). "latn" forces 0-9 for Arabic.
export function intlLocaleOf(locale: Locale): string {
  return locale === "ar" ? "ar-u-nu-latn" : "en-GB";
}
