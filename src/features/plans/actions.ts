"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok } from "@/lib/action-result";
import { PLAN_STATUSES } from "@/lib/enums";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { planSchema } from "./schemas";

export async function savePlan(input: unknown) {
  return runAction(planSchema, input, async ({ id, ...data }) => {
    const supabase = await createClient();
    if (data.assessment_id) {
      // The assessment must belong to the same student.
      const { data: a } = await supabase.from("assessments").select("student_id").eq("id", data.assessment_id).maybeSingle();
      if (!a || a.student_id !== data.student_id) return fail("invalidInput", { assessment_id: "invalid" });
    }
    if (id) {
      const { student_id: _s, ...changes } = data;
      void _s;
      const { error } = await supabase.from("learning_plans").update(changes).eq("id", id);
      if (error) return fail(dbErrorKey(error));
    } else {
      const { data: created, error } = await supabase.from("learning_plans").insert(data).select("id").single();
      if (error || !created) return fail(dbErrorKey(error));
      id = created.id;
    }
    revalidatePath(`/students/${data.student_id}`);
    revalidatePath("/learning-plans");
    return ok({ id: id! });
  });
}

export async function setPlanStatus(id: string, status: string) {
  return runAction(z.object({ id: z.uuid(), status: z.enum(PLAN_STATUSES) }), { id, status }, async ({ id, status }) => {
    const supabase = await createClient();
    const { data, error } = await supabase.from("learning_plans").update({ status }).eq("id", id).select("student_id").single();
    if (error) return fail(dbErrorKey(error));
    revalidatePath(`/learning-plans/${id}`);
    revalidatePath(`/students/${data.student_id}`);
    revalidatePath("/learning-plans");
    return ok();
  });
}
