import type { Database } from "@/types/database";

type E = Database["public"]["Enums"];

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const satisfies readonly E["cefr_level"][];
export const STUDENT_STATUSES = ["prospect", "assessed", "active", "inactive", "archived"] as const satisfies readonly E["student_status"][];
export const GENDERS = ["male", "female"] as const satisfies readonly E["gender"][];
export const RELATIONSHIPS = ["father", "mother", "guardian", "sibling", "spouse", "self", "other"] as const satisfies readonly E["contact_relationship"][];
export const ASSESSMENT_KINDS = ["initial", "follow_up"] as const satisfies readonly E["assessment_kind"][];
export const PLAN_STATUSES = ["draft", "active", "completed", "superseded", "cancelled"] as const satisfies readonly E["learning_plan_status"][];
export const DELIVERY_TYPES = ["individual", "group"] as const satisfies readonly E["delivery_type"][];
export const ENROLLMENT_STATUSES = ["pending", "active", "paused", "completed", "withdrawn"] as const satisfies readonly E["enrollment_status"][];
export const GROUP_STATUSES = ["forming", "active", "closed"] as const satisfies readonly E["group_status"][];

export type CefrLevel = E["cefr_level"];

/** Signed number of CEFR steps from a to b (positive = improvement). */
export function cefrDelta(a: CefrLevel, b: CefrLevel): number {
  return CEFR_LEVELS.indexOf(b) - CEFR_LEVELS.indexOf(a);
}

/** How well a student's level fits a group's level. Used for suggestions only, never for placement. */
export function levelMatch(groupLevel: CefrLevel | null, studentLevel: CefrLevel | null): "same" | "adjacent" | "far" | "unknown" {
  if (!groupLevel || !studentLevel) return "unknown";
  const d = Math.abs(cefrDelta(groupLevel, studentLevel));
  return d === 0 ? "same" : d === 1 ? "adjacent" : "far";
}
