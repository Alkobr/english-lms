import "server-only";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runSync } from "@/server/google/sync";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Keeps generated sessions in step with an enrollment or group after it changes:
 * - not active any more (paused, completed, withdrawn, closed, archived): future sessions from
 *   weekly times that were not changed by hand are cancelled, with the reason recorded;
 * - active: missing sessions for the coming weeks are created.
 * Sessions in the past and sessions moved by hand are never touched.
 */
export async function refreshGeneratedSessions(owner: { enrollmentId?: string; groupId?: string }) {
  const supabase = await createClient();
  let inactive = false;
  let endsOn: string | null = null;
  if (owner.enrollmentId) {
    const { data } = await supabase.from("enrollments").select("status, archived_at, ends_on").eq("id", owner.enrollmentId).maybeSingle();
    if (!data) return;
    inactive = data.status !== "active" || Boolean(data.archived_at);
    endsOn = data.ends_on;
  } else if (owner.groupId) {
    const { data } = await supabase.from("groups").select("status, archived_at").eq("id", owner.groupId).maybeSingle();
    if (!data) return;
    inactive = data.status !== "active" || Boolean(data.archived_at);
  }
  if (inactive) {
    await cancelFuture(supabase, owner, null, "not_active");
  } else {
    // Active again: bring back the future sessions this rule cancelled earlier (resuming a pause).
    let restore = supabase
      .from("sessions")
      .update({ status: "scheduled", status_reason: null })
      .eq("status", "cancelled")
      .in("status_reason", ["not_active", "after_end_date"])
      .gt("starts_at", new Date().toISOString());
    restore = owner.enrollmentId ? restore.eq("enrollment_id", owner.enrollmentId) : restore.eq("group_id", owner.groupId!);
    if (endsOn) restore = restore.lte("occurrence_date", endsOn);
    await restore;
    if (endsOn) await cancelFuture(supabase, owner, endsOn, "after_end_date");
  }
  await supabase.rpc("generate_sessions", {});
  after(async () => {
    await runSync({ pull: false });
  });
}

async function cancelFuture(supabase: Supabase, owner: { enrollmentId?: string; groupId?: string }, after: string | null, reason: string) {
  let q = supabase
    .from("sessions")
    .update({ status: "cancelled", status_reason: reason })
    .eq("status", "scheduled")
    .eq("is_exception", false)
    .not("recurring_schedule_id", "is", null)
    .gt("starts_at", new Date().toISOString());
  q = owner.enrollmentId ? q.eq("enrollment_id", owner.enrollmentId) : q.eq("group_id", owner.groupId!);
  if (after) q = q.gt("occurrence_date", after);
  await q;
}

/** Group members joined or left: future group sessions get or lose their pending attendance rows. */
export async function refreshParticipants() {
  const supabase = await createClient();
  await supabase.rpc("sync_session_participants", {});
}
