import { z } from "zod";
import { GENDERS, RELATIONSHIPS } from "@/lib/enums";
import {
  optionalDate,
  optionalEmail,
  optionalEnum,
  optionalInt,
  optionalPhone,
  optionalText,
  optionalUuid,
  requiredDate,
  requiredText,
} from "@/lib/validation";

export const EDITABLE_STUDENT_STATUSES = ["prospect", "assessed", "active", "inactive"] as const;

const studentFields = {
  full_name: requiredText(120),
  phone: optionalPhone,
  email: optionalEmail,
  social_handle: optionalText(80),
  date_of_birth: optionalDate,
  gender: optionalEnum(GENDERS),
  address: optionalText(300),
  school_grade: optionalInt(1, 12),
  registration_date: requiredDate,
  status: z.enum(EDITABLE_STUDENT_STATUSES, { error: "required" }),
  notes: optionalText(5000),
};

export const studentUpdateSchema = z.object({ id: z.uuid(), ...studentFields });

export const studentCreateSchema = z
  .object({
    ...studentFields,
    guardian_name: optionalText(120),
    guardian_phone: optionalPhone,
    guardian_relationship: optionalEnum(RELATIONSHIPS),
    confirm_duplicate: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    // Every student needs a way to be reached: own phone, email, social account, or a guardian's phone.
    if (!v.phone && !v.email && !v.social_handle && !v.guardian_phone) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "contactRequired" });
    }
    if (v.guardian_phone && !v.guardian_name) {
      ctx.addIssue({ code: "custom", path: ["guardian_name"], message: "required" });
    }
  });

export const contactLinkSchema = z
  .object({
    student_id: z.uuid(),
    contact_id: optionalUuid,
    full_name: optionalText(120),
    phone: optionalPhone,
    email: optionalEmail,
    social_handle: optionalText(80),
    relationship: z.enum(RELATIONSHIPS, { error: "required" }),
    is_primary: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.contact_id) return;
    if (!v.full_name) ctx.addIssue({ code: "custom", path: ["full_name"], message: "required" });
    if (!v.phone && !v.email && !v.social_handle) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "contactRequired" });
    }
  });
