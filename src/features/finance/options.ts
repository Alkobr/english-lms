import "server-only";
import type { Locale } from "@/i18n/config";
import { localizedName } from "@/lib/i18n-options";
import { enrollmentsWithoutPrice, paymentMethods } from "@/server/queries/finance";

export async function methodOptions(locale: Locale) {
  return (await paymentMethods()).map((m) => ({ value: m.id, label: localizedName(m, locale) }));
}

export async function unpricedEnrollmentOptions(locale: Locale) {
  return (await enrollmentsWithoutPrice()).map((e) => ({
    value: e.id!,
    label: e.student_name ?? "",
    hint: localizedName({ name_en: e.category_name_en, name_ar: e.category_name_ar }, locale),
    from: e.starts_on ?? e.enrolled_on ?? new Date().toISOString().slice(0, 10),
  }));
}
