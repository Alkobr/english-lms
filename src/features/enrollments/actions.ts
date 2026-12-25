"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { refreshGeneratedSessions } from "@/server/sessions-sync";
import type { Database } from "@/types/database";
import { enrollmentSchema, promotesStudent } from "./schemas";

type CreateEnrollmentArgs = Database["public"]["Functions"]["create_enrollment"]["Args"];

function revalidate(studentId: string) {
  revalidatePath(`/students/${studentId}`);
  revalidatePath("/students");
  revalidatePath("/courses");
  revalidatePath("/learning-plans", "layout");
  revalidatePath("/sessions", "layout");
}

export async function saveEnrollment(input: unknown) {
  return runAction(enrollmentSchema, input, async ({ id, group_id, ...data }) => {
    const supabase = await createClient();

    if (id) {
      // The student and the teaching type never change after creation (create a new enrollment instead).
      const { student_id: _s, delivery_type: _d, ...changes } = data;
      void _s;
      void _d;
      const { data: row, error } = await supabase.from("enrollments").update(changes).eq("id", id).select("student_id").single();
      if (error || !row) return fail(dbErrorKey(error));
      if (promotesStudent(data.status)) await promoteStudent(row.student_id);
      await refreshGeneratedSessions({ enrollmentId: id });
      revalidate(row.student_id);
      return ok({ id });
    }

    // One transaction: enrollment + optional first group membership + W1 student status (see migration).
    const { data: createdId, error } = await supabase.rpc("create_enrollment", {
      p_student_id: data.student_id,
      p_category_id: data.category_id,
      p_delivery_type: data.delivery_type,
      p_learning_plan_id: data.learning_plan_id ?? null,
      p_enrolled_on: data.enrolled_on,
      p_starts_on: data.starts_on ?? null,
      p_ends_on: data.ends_on ?? null,
      p_status: data.status,
      p_default_duration_minutes: data.default_duration_minutes ?? null,
      p_notes: data.notes ?? null,
      p_group_id: group_id ?? null,
    } as unknown as CreateEnrollmentArgs); // the generated types don't mark nullable SQL parameters
    if (error || !createdId) {
      if (error?.code === "23514" && group_id) return fail("invalidInput", { group_id: "invalid" });
      return fail(dbErrorKey(error));
    }
    if (group_id) revalidatePath(`/courses/groups/${group_id}`);
    revalidate(data.student_id);
    return ok({ id: createdId });
  });
}

/** W1: a prospect or assessed student becomes active once an enrollment is active. Other statuses are left alone. */
async function promoteStudent(studentId: string) {
  const supabase = await createClient();
  await supabase.from("students").update({ status: "active" }).eq("id", studentId).in("status", ["prospect", "assessed"]);
}

export async function setEnrollmentArchived(id: string, archived: boolean) {
  return runAction(z.object({ id: z.uuid(), archived: z.boolean() }), { id, archived }, async ({ id, archived }) => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("enrollments")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", id)
      .select("student_id")
      .single();
    if (error || !data) return fail(dbErrorKey(error));
    await refreshGeneratedSessions({ enrollmentId: id });
    revalidate(data.student_id);
    return ok();
  });
}
