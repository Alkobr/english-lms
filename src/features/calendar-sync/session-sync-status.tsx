import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StatusBadge, type Tone } from "@/components/data/status-badge";
import { createAdminClient } from "@/lib/supabase/admin";
import { activeConnection, calendarConfigured } from "@/server/google/sync";

const tone: Record<string, Tone> = { synced: "success", pending: "info", error: "danger", conflict: "warning", unlinked: "neutral" };

/** Google Calendar state of one session, shown only when Google is connected. */
export async function SessionSyncStatus({ sessionId, cancelled }: { sessionId: string; cancelled: boolean }) {
  if (!calendarConfigured()) return null;
  const admin = createAdminClient();
  const conn = await activeConnection(admin);
  if (!conn) return null;
  const t = await getTranslations("calendarSync");
  const [{ data: mapping }, { count: waiting }] = await Promise.all([
    admin.from("calendar_event_mappings").select("sync_state").eq("session_id", sessionId).maybeSingle(),
    admin.from("calendar_sync_jobs").select("id", { count: "exact", head: true }).eq("session_id", sessionId).in("status", ["queued", "running", "failed"]),
  ]);
  const state = (waiting ?? 0) > 0 ? "pending" : (mapping?.sync_state ?? (cancelled ? "unlinked" : "pending"));
  return (
    <Link href="/settings#calendar" className="inline-flex items-center gap-1.5 text-xs hover:underline">
      <span className="text-muted-foreground">{t("title")}:</span>
      <StatusBadge tone={tone[state] ?? "neutral"}>{t(`state.${state}`)}</StatusBadge>
    </Link>
  );
}
