import type { Option } from "@/components/forms/fields";

type Translator = (key: string) => string;

/** Builds select options from enum values using "enums.<group>.<value>" labels. */
export function enumOptions(t: Translator, group: string, values: readonly string[]): Option[] {
  return values.map((value) => ({ value, label: t(`enums.${group}.${value}`) }));
}

export function localizedName(row: { name_en: string | null; name_ar: string | null }, locale: string): string {
  return (locale === "ar" ? row.name_ar : row.name_en) ?? row.name_en ?? row.name_ar ?? "";
}
