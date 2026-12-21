import "server-only";
import { getLocale, getTranslations } from "next-intl/server";
import type { Option } from "@/components/forms/fields";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { studentAssessments } from "@/server/queries/assessments";
import { activeCategories } from "@/server/queries/students";

/** Select options shared by the new and edit plan pages. */
export async function planFormOptions(studentId: string, keepCategoryId?: string | null) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();
  const [assessments, categories] = await Promise.all([studentAssessments(studentId), activeCategories()]);
  const assessmentOptions: Option[] = assessments.map((a) => ({
    value: a.id,
    label: `${formatDate(a.assessed_on, locale)} · ${a.cefr_level} · ${t(`enums.assessmentKind.${a.kind}`)}`,
  }));
  const categoryOptions: Option[] = categories
    .filter((c) => c.is_active || c.id === keepCategoryId)
    .map((c) => ({ value: c.id, label: localizedName(c, locale) }));
  return { assessments, assessmentOptions, categoryOptions, separator: locale === "ar" ? "، " : ", " };
}
