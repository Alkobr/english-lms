import { z } from "zod";
import { CEFR_LEVELS, GROUP_STATUSES } from "@/lib/enums";
import { optionalEnum, optionalText, optionalUuid, requiredDate, requiredText } from "@/lib/validation";

export const groupSchema = z.object({
  id: optionalUuid,
  code: requiredText(40),
  name: requiredText(120),
  category_id: z.uuid({ error: "required" }),
  cefr_level: optionalEnum(CEFR_LEVELS),
  objectives: optionalText(4000),
  status: z.enum(GROUP_STATUSES, { error: "required" }),
  created_on: requiredDate,
  notes: optionalText(4000),
});

export const addMemberSchema = z.object({
  group_id: z.uuid(),
  enrollment_id: z.uuid({ error: "required" }),
  joined_on: requiredDate,
});

export const endMembershipSchema = z.object({
  membership_id: z.uuid(),
  left_on: requiredDate,
  leave_reason: optionalText(500),
});
