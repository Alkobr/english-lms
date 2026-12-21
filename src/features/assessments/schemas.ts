import { z } from "zod";
import { ASSESSMENT_KINDS, CEFR_LEVELS } from "@/lib/enums";
import { optionalEnum, optionalText, optionalUuid, requiredDate } from "@/lib/validation";

export const assessmentSchema = z.object({
  id: optionalUuid,
  student_id: z.uuid(),
  assessed_on: requiredDate,
  kind: z.enum(ASSESSMENT_KINDS, { error: "required" }),
  cefr_level: z.enum(CEFR_LEVELS, { error: "required" }),
  target_cefr_level: optionalEnum(CEFR_LEVELS),
  strengths: optionalText(4000),
  weaknesses: optionalText(4000),
  improvement_areas: optionalText(4000),
  goals: optionalText(4000),
  recommendations: optionalText(4000),
  notes: optionalText(4000),
});
