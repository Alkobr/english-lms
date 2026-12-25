import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  localParts,
  monthGrid,
  orderedWeekdays,
  queryWindow,
  stepAnchor,
  viewRange,
  weekDays,
  weekStartOf,
  weekdayOf,
} from "@/lib/schedule";
import { sessionFormSchema, scheduleSchema, attendanceSchema, rescheduleSchema } from "@/features/sessions/schemas";
import { businessToday } from "@/lib/dates";
import { isPastLocal, minStartTime, overlapAt } from "@/lib/schedule";

const future = addDays(businessToday(), 3);

describe("calendar dates", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("adds months without overflowing short months", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });

  it("numbers weekdays like the database (0 = Sunday)", () => {
    expect(weekdayOf("2026-12-27")).toBe(0);
    expect(weekdayOf("2026-12-26")).toBe(6);
  });

  it("starts the week on Saturday in Arabic and Monday in English", () => {
    expect(weekStartOf("2026-12-29", "ar")).toBe("2026-12-26");
    expect(weekStartOf("2026-12-29", "en")).toBe("2026-12-28");
    expect(weekStartOf("2026-12-26", "ar")).toBe("2026-12-26");
    expect(weekDays("2026-12-29", "en")).toHaveLength(7);
    expect(orderedWeekdays("ar")).toEqual([6, 0, 1, 2, 3, 4, 5]);
    expect(orderedWeekdays("en")).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it("builds whole weeks for a month", () => {
    const grid = monthGrid("2027-02-10", "en");
    expect(grid[0][0]).toBe("2027-02-01");
    expect(grid.flat()).toContain("2027-02-28");
    expect(grid.every((w) => w.length === 7)).toBe(true);
  });

  it("gives each view its range and step", () => {
    expect(viewRange("day", "2026-12-29", "en")).toEqual({ from: "2026-12-29", to: "2026-12-30" });
    expect(viewRange("week", "2026-12-29", "ar")).toEqual({ from: "2026-12-26", to: "2027-01-02" });
    expect(stepAnchor("month", "2027-01-31", 1)).toBe("2027-02-01");
    expect(stepAnchor("week", "2026-12-29", -1)).toBe("2026-12-22");
  });

  it("queries a day more on each side of the local range", () => {
    expect(queryWindow("2026-12-28", "2027-01-04")).toEqual({ gte: "2026-12-27T00:00:00Z", lt: "2027-01-05T00:00:00Z" });
  });
});

describe("business time zone", () => {
  it("shows winter and summer lessons at the same wall-clock time", () => {
    expect(localParts("2026-12-28T14:30:00Z")).toMatchObject({ date: "2026-12-28", time: "16:30" });
    expect(localParts("2026-07-06T13:30:00Z")).toMatchObject({ date: "2026-07-06", time: "16:30" });
  });

  it("puts a late-evening UTC instant on the next local day", () => {
    expect(localParts("2026-12-28T22:30:00Z").date).toBe("2026-12-29");
  });
});

describe("session schemas", () => {
  const base = {
    weekday: "1",
    start_time: "16:30",
    duration_minutes: "60",
    effective_from: future,
  };

  it("accepts a weekly slot for one owner", () => {
    expect(scheduleSchema.safeParse({ ...base, enrollment_id: "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c" }).success).toBe(true);
  });

  it("rejects a slot with no owner or a bad time", () => {
    expect(scheduleSchema.safeParse(base).success).toBe(false);
    expect(
      scheduleSchema.safeParse({ ...base, start_time: "25:00", group_id: "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c" }).success,
    ).toBe(false);
  });

  it("needs a student for an assessment and an enrollment or group for a lesson", () => {
    const s = { date: future, start_time: "10:00", duration_minutes: "45", force: false };
    expect(sessionFormSchema.safeParse({ ...s, session_type: "assessment" }).success).toBe(false);
    expect(
      sessionFormSchema.safeParse({ ...s, session_type: "assessment", student_id: "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c" }).success,
    ).toBe(true);
    expect(sessionFormSchema.safeParse({ ...s, session_type: "lesson" }).success).toBe(false);
  });

  it("only accepts known attendance marks", () => {
    const id = "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c";
    expect(attendanceSchema.safeParse({ session_id: id, rows: [{ id, attendance: "present" }] }).success).toBe(true);
    expect(attendanceSchema.safeParse({ session_id: id, rows: [{ id, attendance: "maybe" }] }).success).toBe(false);
  });
});

describe("no booking in the past", () => {
  const now = new Date("2026-12-25T13:31:00Z"); // 15:31 in Palestine

  it("offers only later times today, everything on later days", () => {
    expect(minStartTime("2026-12-25", now)).toBe("15:45");
    expect(minStartTime("2026-12-26", now)).toBeUndefined();
    expect(minStartTime("2026-12-24", now)).toBe("24:00");
  });

  it("knows which local times have passed", () => {
    expect(isPastLocal("2026-12-25", "15:30", now)).toBe(true);
    expect(isPastLocal("2026-12-25", "15:45", now)).toBe(false);
    expect(isPastLocal("2026-12-24", "23:00", now)).toBe(true);
  });

  it("refuses a past date or time when booking or moving", () => {
    const id = "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c";
    const yesterday = addDays(businessToday(), -1);
    const r = rescheduleSchema.safeParse({ session_id: id, date: yesterday, start_time: "10:00", duration_minutes: 60 });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("pastDate");
    expect(scheduleSchema.safeParse({ weekday: "1", start_time: "16:30", duration_minutes: "60", effective_from: yesterday, group_id: id }).success).toBe(false);
  });
});

describe("taken times", () => {
  const busy = [{ start: 4 * 60, end: 5 * 60, label: "A" }, { start: 16 * 60, end: 17 * 60 + 30, label: "B" }];
  it("blocks any start that would overlap a booked session at the chosen length", () => {
    expect(overlapAt("04:00", 60, busy)?.label).toBe("A");
    expect(overlapAt("04:30", 15, busy)?.label).toBe("A");
    expect(overlapAt("03:30", 60, busy)?.label).toBe("A");
    expect(overlapAt("15:30", 45, busy)?.label).toBe("B");
  });
  it("allows back-to-back sessions", () => {
    expect(overlapAt("03:00", 60, busy)).toBeUndefined();
    expect(overlapAt("05:00", 60, busy)).toBeUndefined();
    expect(overlapAt("17:30", 30, busy)).toBeUndefined();
  });
});
