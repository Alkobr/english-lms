import type { Tone } from "@/components/data/status-badge";
import type { Locale } from "@/i18n/config";
import { localizedName } from "@/lib/i18n-options";

export const sessionStatusTone: Record<string, Tone> = {
  scheduled: "brand",
  completed: "success",
  cancelled: "neutral",
  rescheduled: "info",
  no_show: "warning",
};

export const attendanceTone: Record<string, Tone> = {
  pending: "neutral",
  present: "success",
  late: "info",
  absent: "danger",
  excused: "warning",
};

type Labelled = {
  group_code?: string | null;
  group_name?: string | null;
  student_name?: string | null;
  title?: string | null;
};

/** Who the session is for: the group's code and name, or the student's name. */
export function sessionWho(s: Labelled): string {
  if (s.group_code) return `${s.group_code} · ${s.group_name ?? ""}`;
  return s.student_name ?? "";
}

export function sessionCategory(
  s: { category_name_en?: string | null; category_name_ar?: string | null },
  locale: Locale,
): string {
  return localizedName({ name_en: s.category_name_en ?? null, name_ar: s.category_name_ar ?? null }, locale);
}

/** Calendar colour per kind of session, from the existing design tokens. */
export function sessionColor(s: { session_type?: string | null; group_id?: string | null; status?: string | null }): string {
  if (s.status === "cancelled") return "border-s-muted-foreground/40 bg-muted text-muted-foreground line-through decoration-muted-foreground/50";
  if (s.session_type === "assessment") return "border-s-warning bg-warning-soft";
  if (s.group_id) return "border-s-info bg-info-soft";
  return "border-s-primary bg-accent";
}
