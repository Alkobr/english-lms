"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { categorySchema } from "./schemas";

export async function saveCategory(input: unknown) {
  return runAction(categorySchema, input, async (data) => {
    const supabase = await createClient();
    const row = { name_en: data.name_en, name_ar: data.name_ar, sort_order: data.sort_order ?? 0 };
    const { error } = data.id
      ? await supabase.from("course_categories").update(row).eq("id", data.id)
      : await supabase.from("course_categories").insert({ ...row, code: data.code });
    if (error) return fail(dbErrorKey(error));
    revalidatePath("/settings");
    return ok();
  });
}

const idSchema = z.object({ id: z.uuid() });

/** Deletes only a category that nothing uses; otherwise tells the UI to deactivate instead. */
export async function deleteCategory(id: string) {
  return runAction(idSchema, { id }, async ({ id }) => {
    const supabase = await createClient();
    const { data: usage } = await supabase.from("category_usage").select("usage_count").eq("category_id", id).maybeSingle();
    if ((usage?.usage_count ?? 0) > 0) return fail("inUse");
    const { error } = await supabase.from("course_categories").delete().eq("id", id);
    if (error) return fail(dbErrorKey(error));
    revalidatePath("/settings");
    return ok();
  });
}

export async function setCategoryActive(id: string, isActive: boolean) {
  return runAction(idSchema.extend({ isActive: z.boolean() }), { id, isActive }, async ({ id, isActive }) => {
    const supabase = await createClient();
    const { error } = await supabase.from("course_categories").update({ is_active: isActive }).eq("id", id);
    if (error) return fail(dbErrorKey(error));
    revalidatePath("/settings");
    return ok();
  });
}
