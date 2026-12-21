import "server-only";
import { getLocale } from "next-intl/server";
import type { Option } from "@/components/forms/fields";
import type { Locale } from "@/i18n/config";
import { localizedName } from "@/lib/i18n-options";
import { activeCategories } from "@/server/queries/students";

export async function groupCategoryOptions(keepCategoryId?: string | null): Promise<Option[]> {
  const locale = (await getLocale()) as Locale;
  const categories = await activeCategories();
  return categories
    .filter((c) => c.is_active || c.id === keepCategoryId)
    .map((c) => ({ value: c.id, label: localizedName(c, locale) }));
}
