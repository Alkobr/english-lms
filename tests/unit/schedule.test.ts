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
import { sessionFormSchema, scheduleSchema, attendanceSchema } from "@/features/sessions/schemas";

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
    effective_from: "2026-12-28",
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
    const s = { date: "2026-12-28", start_time: "10:00", duration_minutes: "45", force: false };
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
