"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { assessmentSchema } from "./schemas";

export async function saveAssessment(input: unknown) {
  return runAction(assessmentSchema, input, async ({ id, ...data }) => {
    const supabase = await createClient();
    if (id) {
      const { student_id: _ignored, ...changes } = data;
      void _ignored;
      const { error } = await supabase.from("assessments").update(changes).eq("id", id);
      if (error) return fail(dbErrorKey(error));
    } else {
      const { data: created, error } = await supabase.from("assessments").insert(data).select("id").single();
      if (error || !created) return fail(dbErrorKey(error));
      id = created.id;
      // Workflow W1: a prospect becomes "assessed" after the first assessment.
      await supabase.from("students").update({ status: "assessed" }).eq("id", data.student_id).eq("status", "prospect");
    }
    revalidatePath(`/students/${data.student_id}`);
    revalidatePath("/assessments");
    return ok({ id: id! });
  });
}

export async function setAssessmentArchived(id: string, archived: boolean) {
  return runAction(z.object({ id: z.uuid(), archived: z.boolean() }), { id, archived }, async ({ id, archived }) => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("assessments")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", id)
      .select("student_id")
      .single();
    if (error) return fail(dbErrorKey(error));
    revalidatePath(`/students/${data.student_id}`);
    revalidatePath("/assessments");
    return ok();
  });
}
