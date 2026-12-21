import { describe, expect, it } from "vitest";
import { enrollmentSchema, promotesStudent } from "@/features/enrollments/schemas";
import { addMemberSchema, endMembershipSchema, groupSchema } from "@/features/groups/schemas";
import { planSchema } from "@/features/plans/schemas";
import { rankSuggestions } from "@/lib/group-suggestions";

const S = "6fa1bdc1-f949-4dca-b925-c133e08f2db5";
const C = "0b6a1c1e-2f6d-4b8e-9a3c-1d2e3f4a5b6c";

const enrollment = {
  student_id: S,
  category_id: C,
  delivery_type: "individual",
  enrolled_on: "2027-01-01",
  status: "pending",
};

describe("enrollmentSchema", () => {
  it("accepts a minimal enrollment and turns empty fields into null", () => {
    const r = enrollmentSchema.parse({ ...enrollment, starts_on: "", notes: "", default_duration_minutes: "" });
    expect(r.starts_on).toBeNull();
    expect(r.notes).toBeNull();
    expect(r.default_duration_minutes).toBeNull();
  });
  it("rejects an end date before the start date", () => {
    const r = enrollmentSchema.safeParse({ ...enrollment, starts_on: "2027-02-01", ends_on: "2027-01-01" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("endBeforeStart");
  });
  it("only lets group enrollments choose a group", () => {
    expect(enrollmentSchema.safeParse({ ...enrollment, group_id: C }).success).toBe(false);
    expect(enrollmentSchema.safeParse({ ...enrollment, delivery_type: "group", group_id: C }).success).toBe(true);
  });
  it("keeps session length within 15 to 480 minutes", () => {
    expect(enrollmentSchema.safeParse({ ...enrollment, default_duration_minutes: "10" }).success).toBe(false);
    expect(enrollmentSchema.parse({ ...enrollment, default_duration_minutes: "60" }).default_duration_minutes).toBe(60);
  });
  it("requires a category and a teaching type", () => {
    const r = enrollmentSchema.safeParse({ ...enrollment, category_id: undefined, delivery_type: undefined });
    expect(r.success).toBe(false);
  });
  it("only an active enrollment makes the student active", () => {
    expect(promotesStudent("active")).toBe(true);
    expect(promotesStudent("pending")).toBe(false);
    expect(promotesStudent("paused")).toBe(false);
  });
});

describe("planSchema", () => {
  const plan = { student_id: S, status: "active", focus_skills: "" };
  it("splits focus skills on English and Arabic commas", () => {
    expect(planSchema.parse({ ...plan, focus_skills: "speaking, listening ، grammar" }).focus_skills).toEqual([
      "speaking",
      "listening",
      "grammar",
    ]);
  });
  it("allows half sessions per week but not other fractions", () => {
    expect(planSchema.parse({ ...plan, sessions_per_week: "1.5" }).sessions_per_week).toBe(1.5);
    expect(planSchema.safeParse({ ...plan, sessions_per_week: "1.3" }).success).toBe(false);
  });
  it("rejects negative estimates", () => {
    expect(planSchema.safeParse({ ...plan, estimated_weeks: "-1" }).success).toBe(false);
  });
});

describe("group schemas", () => {
  it("requires code, name, category and date", () => {
    const r = groupSchema.safeParse({ code: " ", name: "", status: "forming" });
    expect(r.success).toBe(false);
    const fields = r.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["code", "name", "category_id", "created_on"]));
  });
  it("validates membership dates", () => {
    expect(addMemberSchema.safeParse({ group_id: C, enrollment_id: S, joined_on: "01/02/2027" }).success).toBe(false);
    expect(endMembershipSchema.parse({ membership_id: C, left_on: "2027-03-01", leave_reason: "" }).leave_reason).toBeNull();
  });
});

describe("rankSuggestions", () => {
  const c = (name: string, level: "A1" | "A2" | "B1" | "B2" | null, status = "active") => ({
    enrollment_id: name,
    student_name: name,
    student_level: level,
    status,
  });
  it("puts same level first, then adjacent, then not assessed, then different level", () => {
    const r = rankSuggestions("A2", [c("far", "B2"), c("none", null), c("adj", "B1"), c("same", "A2")]);
    expect(r.map((x) => [x.student_name, x.match])).toEqual([
      ["same", "same"],
      ["adj", "adjacent"],
      ["none", "unknown"],
      ["far", "far"],
    ]);
  });
  it("prefers active enrollments, then sorts by name", () => {
    const r = rankSuggestions("A2", [c("Zaid", "A2"), c("Adam", "A2", "pending"), c("Basel", "A2")]);
    expect(r.map((x) => x.student_name)).toEqual(["Basel", "Zaid", "Adam"]);
  });
  it("marks everyone unknown when the group has no level", () => {
    expect(rankSuggestions(null, [c("a", "A1")])[0].match).toBe("unknown");
  });
});
