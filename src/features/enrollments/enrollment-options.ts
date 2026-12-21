import "server-only";
import { getLocale, getTranslations } from "next-intl/server";
import type { Option } from "@/components/forms/fields";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { openGroups } from "@/server/queries/enrollments";
import { studentPlans } from "@/server/queries/plans";
import { activeCategories } from "@/server/queries/students";
import type { GroupOption } from "./enrollment-form";

export async function enrollmentFormOptions(studentId: string, keepCategoryId?: string | null) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();
  const [categories, plans, groups] = await Promise.all([activeCategories(), studentPlans(studentId), openGroups()]);
  const categoryOptions: Option[] = categories
    .filter((c) => c.is_active || c.id === keepCategoryId)
    .map((c) => ({ value: c.id, label: localizedName(c, locale) }));
  const planOptions: Option[] = plans.map((p) => ({
    value: p.id,
    label: `${p.current_cefr_level ?? "?"} → ${p.target_cefr_level ?? "?"} · ${t(`enums.planStatus.${p.status}`)} · ${formatDate(p.created_at, locale)}`,
  }));
  const groupOptions: GroupOption[] = groups.map((g) => ({
    value: g.id,
    label: `${g.code} · ${g.name}${g.cefr_level ? ` · ${g.cefr_level}` : ""}`,
    category_id: g.category_id,
  }));
  return { categoryOptions, planOptions, groupOptions, plans };
}
