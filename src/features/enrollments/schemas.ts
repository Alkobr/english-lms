import { z } from "zod";
import { DELIVERY_TYPES, ENROLLMENT_STATUSES } from "@/lib/enums";
import { optionalDate, optionalInt, optionalText, optionalUuid, requiredDate } from "@/lib/validation";

export const enrollmentSchema = z
  .object({
    id: optionalUuid,
    student_id: z.uuid(),
    category_id: z.uuid({ error: "required" }),
    delivery_type: z.enum(DELIVERY_TYPES, { error: "required" }),
    learning_plan_id: optionalUuid,
    enrolled_on: requiredDate,
    starts_on: optionalDate,
    ends_on: optionalDate,
    status: z.enum(ENROLLMENT_STATUSES, { error: "required" }),
    default_duration_minutes: optionalInt(15, 480),
    notes: optionalText(4000),
    /** Only used when creating a group enrollment: place the student in this group now. */
    group_id: optionalUuid,
  })
  .superRefine((v, ctx) => {
    if (v.starts_on && v.ends_on && v.ends_on < v.starts_on) {
      ctx.addIssue({ code: "custom", path: ["ends_on"], message: "endBeforeStart" });
    }
    if (v.group_id && v.delivery_type !== "group") {
      ctx.addIssue({ code: "custom", path: ["group_id"], message: "invalid" });
    }
  });

export type EnrollmentInput = z.output<typeof enrollmentSchema>;

/** Statuses after which the student counts as an active learner (workflow W1). */
export function promotesStudent(status: EnrollmentInput["status"]): boolean {
  return status === "active";
}
