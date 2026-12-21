import { z } from "zod";
import { CEFR_LEVELS, PLAN_STATUSES } from "@/lib/enums";
import { optionalEnum, optionalInt, optionalText, optionalUuid } from "@/lib/validation";

const sessionsPerWeek = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? null : typeof v === "string" ? Number(v.replace(",", ".")) : v),
  z
    .number({ error: "invalidNumber" })
    .min(0, { error: "outOfRange" })
    .max(14, { error: "outOfRange" })
    .refine((n) => Number.isInteger(n * 2), { error: "invalidNumber" })
    .nullable(),
) as unknown as z.ZodType<number | null, number | string | null | undefined>;

/** "speaking, listening ,  vocabulary" -> ["speaking", "listening", "vocabulary"] */
const skillList = z.preprocess(
  (v) =>
    typeof v === "string"
      ? v
          .split(/[,،\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : v,
  z.array(z.string().max(60, { error: "tooLong" })).max(20, { error: "tooLong" }),
) as unknown as z.ZodType<string[], string | string[]>;

export const planSchema = z.object({
  id: optionalUuid,
  student_id: z.uuid(),
  assessment_id: optionalUuid,
  current_cefr_level: optionalEnum(CEFR_LEVELS),
  target_cefr_level: optionalEnum(CEFR_LEVELS),
  objectives: optionalText(4000),
  focus_skills: skillList,
  weaknesses: optionalText(4000),
  recommended_category_id: optionalUuid,
  estimated_weeks: optionalInt(0, 520),
  estimated_sessions: optionalInt(0, 2000),
  sessions_per_week: sessionsPerWeek,
  status: z.enum(PLAN_STATUSES, { error: "required" }),
  notes: optionalText(4000),
});
