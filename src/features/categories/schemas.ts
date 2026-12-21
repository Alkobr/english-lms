import { z } from "zod";
import { optionalInt, optionalUuid, requiredText } from "@/lib/validation";

export const categorySchema = z.object({
  id: optionalUuid,
  code: z
    .string()
    .trim()
    .min(1, { error: "required" })
    .max(40, { error: "tooLong" })
    .regex(/^[a-z0-9_]+$/, { error: "codeFormat" }),
  name_en: requiredText(80),
  name_ar: requiredText(80),
  sort_order: optionalInt(0, 9999),
});

export type CategoryInput = z.input<typeof categorySchema>;
