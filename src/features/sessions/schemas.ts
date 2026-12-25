import { z } from "zod";
import { optionalDate, optionalText, optionalUuid, requiredDate } from "@/lib/validation";
import { isPastLocal, TIME_OF_DAY } from "@/lib/schedule";
import { businessToday } from "@/lib/dates";

export const SESSION_TYPES = ["lesson", "makeup", "assessment"] as const;
export const ATTENDANCE = ["pending", "present", "late", "absent", "excused"] as const;
/** Statuses Mohammed sets by hand. "Rescheduled" is never set directly: moving a session keeps it scheduled. */
export const SETTABLE_STATUSES = ["scheduled", "completed", "cancelled", "no_show"] as const;

const int = (min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v),
    z
      .number({ error: "required" })
      .int({ error: "invalidNumber" })
      .min(min, { error: "outOfRange" })
      .max(max, { error: "outOfRange" }),
  ) as unknown as z.ZodType<number, number | string>;

const timeOfDay = z.string({ error: "required" }).regex(TIME_OF_DAY, { error: "invalidTime" });

const optionalUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.url({ protocol: /^https?$/, error: "invalidUrl" }).max(500, { error: "tooLong" }).nullable().optional(),
) as unknown as z.ZodType<string | null | undefined, string | null | undefined>;

const duration = int(15, 480);

/** A weekly slot for an individual enrollment or a group. */
export const scheduleSchema = z
  .object({
    enrollment_id: optionalUuid.optional(),
    group_id: optionalUuid.optional(),
    weekday: int(0, 6),
    start_time: timeOfDay,
    duration_minutes: duration,
    effective_from: requiredDate,
    effective_until: optionalDate.optional(),
    location: optionalText(200).optional(),
    meeting_url: optionalUrl,
  })
  .superRefine((v, ctx) => {
    if (v.effective_from < businessToday()) ctx.addIssue({ code: "custom", path: ["effective_from"], message: "pastDate" });
    if (Boolean(v.enrollment_id) === Boolean(v.group_id)) ctx.addIssue({ code: "custom", path: ["_form"], message: "invalid" });
    if (v.effective_until && v.effective_until < v.effective_from) {
      ctx.addIssue({ code: "custom", path: ["effective_until"], message: "endBeforeStart" });
    }
  });

/** "This and following": the slot changes from a date on; earlier sessions stay as they were. */
export const changeScheduleSchema = z.object({
  schedule_id: z.uuid(),
  from: requiredDate,
  weekday: int(0, 6),
  start_time: timeOfDay,
  duration_minutes: duration,
  location: optionalText(200).optional(),
  meeting_url: optionalUrl,
});

export const endScheduleSchema = z.object({
  schedule_id: z.uuid(),
  last_date: requiredDate,
});

/** One-off session: a lesson or make-up for an enrollment or group, or an assessment booking for a student. */
export const sessionFormSchema = z
  .object({
    session_type: z.enum(SESSION_TYPES, { error: "required" }),
    target: optionalText(80).optional(),
    student_id: optionalUuid.optional(),
    date: requiredDate,
    start_time: timeOfDay,
    duration_minutes: duration,
    location: optionalText(200).optional(),
    meeting_url: optionalUrl,
    title: optionalText(120).optional(),
    notes: optionalText(4000).optional(),
    force: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    notInPast(v, ctx);
    if (v.session_type === "assessment") {
      if (!v.student_id) ctx.addIssue({ code: "custom", path: ["student_id"], message: "required" });
    } else if (!v.target || !/^(e|g):[0-9a-f-]{36}$/i.test(v.target)) {
      ctx.addIssue({ code: "custom", path: ["target"], message: "required" });
    }
  });

/** A session can only be booked or moved to a time that hasn't passed yet. */
function notInPast(v: { date: string; start_time: string }, ctx: z.RefinementCtx) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !TIME_OF_DAY.test(v.start_time)) return;
  if (v.date < businessToday()) ctx.addIssue({ code: "custom", path: ["date"], message: "pastDate" });
  else if (isPastLocal(v.date, v.start_time)) ctx.addIssue({ code: "custom", path: ["start_time"], message: "pastTime" });
}

export const rescheduleSchema = z
  .object({
    session_id: z.uuid(),
    date: requiredDate,
    start_time: timeOfDay,
    duration_minutes: duration,
    force: z.boolean().optional(),
  })
  .superRefine(notInPast);

export const statusSchema = z
  .object({
    session_id: z.uuid(),
    status: z.enum(SETTABLE_STATUSES),
    reason: optionalText(500).optional(),
  });

export const attendanceSchema = z.object({
  session_id: z.uuid(),
  rows: z
    .array(
      z.object({
        id: z.uuid(),
        attendance: z.enum(ATTENDANCE),
        attendance_note: optionalText(500).optional(),
      }),
    )
    .min(1)
    .max(60),
});

export const sessionDetailsSchema = z.object({
  session_id: z.uuid(),
  title: optionalText(120).optional(),
  location: optionalText(200).optional(),
  meeting_url: optionalUrl,
  notes: optionalText(4000).optional(),
});

/** Splits the "e:<id>" / "g:<id>" choice of the session form. */
export function parseTarget(target: string | null | undefined): { enrollment_id: string | null; group_id: string | null } {
  if (!target) return { enrollment_id: null, group_id: null };
  const [kind, id] = [target.slice(0, 1), target.slice(2)];
  return { enrollment_id: kind === "e" ? id : null, group_id: kind === "g" ? id : null };
}
