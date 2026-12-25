"use server";

import { revalidatePath } from "next/cache";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { refreshGeneratedSessions, refreshParticipants } from "@/server/sessions-sync";
import { addMemberSchema, endMembershipSchema, groupSchema } from "./schemas";

function revalidateGroup(groupId: string) {
  revalidatePath(`/courses/groups/${groupId}`);
  revalidatePath("/courses");
  revalidatePath("/students", "layout");
  revalidatePath("/sessions", "layout");
}

export async function saveGroup(input: unknown) {
  return runAction(groupSchema, input, async ({ id, ...data }) => {
    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("groups").update(data).eq("id", id);
      if (error) return fail(dbErrorKey(error), error.code === "23505" ? { code: "duplicate" } : undefined);
    } else {
      const { data: created, error } = await supabase.from("groups").insert(data).select("id").single();
      if (error || !created) return fail(dbErrorKey(error), error?.code === "23505" ? { code: "duplicate" } : undefined);
      id = created.id;
    }
    await refreshGeneratedSessions({ groupId: id! });
    revalidateGroup(id!);
    return ok({ id: id! });
  });
}

/** Mohammed confirms each placement. Membership opens from the join date; history is never deleted. */
export async function addMember(input: unknown) {
  return runAction(addMemberSchema, input, async (data) => {
    const supabase = await createClient();
    const [{ data: group }, { data: enrollment }] = await Promise.all([
      supabase.from("groups").select("category_id, status").eq("id", data.group_id).maybeSingle(),
      supabase.from("enrollments").select("category_id, delivery_type, student_id").eq("id", data.enrollment_id).maybeSingle(),
    ]);
    if (!group || !enrollment) return fail("notFound");
    if (group.status === "closed") return fail("groupClosed");
    if (enrollment.delivery_type !== "group") return fail("notGroupEnrollment");
    if (enrollment.category_id !== group.category_id) return fail("categoryMismatch");

    const { error } = await supabase.from("group_memberships").insert(data);
    if (error) return fail(error.code === "23P01" ? "alreadyInGroup" : dbErrorKey(error));
    await refreshParticipants();
    revalidateGroup(data.group_id);
    revalidatePath(`/students/${enrollment.student_id}`);
    return ok();
  });
}

export async function endMembership(input: unknown) {
  return runAction(endMembershipSchema, input, async ({ membership_id, left_on, leave_reason }) => {
    const supabase = await createClient();
    const { data: m } = await supabase
      .from("group_memberships")
      .select("group_id, joined_on, left_on")
      .eq("id", membership_id)
      .maybeSingle();
    if (!m) return fail("notFound");
    if (left_on < m.joined_on) return fail("invalidInput", { left_on: "endBeforeStart" });
    const { error } = await supabase.from("group_memberships").update({ left_on, leave_reason }).eq("id", membership_id);
    if (error) return fail(dbErrorKey(error));
    await refreshParticipants();
    revalidateGroup(m.group_id);
    return ok();
  });
}
