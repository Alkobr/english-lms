"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { ok } from "@/lib/action-result";

export type SearchHit = { kind: "student" | "group"; id: string; title: string; subtitle: string | null; level: string | null };

/** Quick search across students (name, phone, guardian phone) and groups (code, name). */
export async function quickSearch(query: string) {
  return runAction(z.object({ q: z.string().trim().min(1).max(60) }), { q: query }, async ({ q }) => {
    const safe = q.replace(/[%_,()\\*:."]/g, " ").replace(/\s+/g, " ").trim();
    if (!safe) return ok<SearchHit[]>([]);
    const supabase = await createClient();
    const [students, groups] = await Promise.all([
      supabase
        .from("student_list")
        .select("id, full_name, phone, current_level, status")
        .is("archived_at", null)
        .or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%,primary_contact_phone.ilike.%${safe}%`)
        .order("full_name")
        .limit(8),
      supabase
        .from("group_list")
        .select("id, code, name, cefr_level")
        .is("archived_at", null)
        .or(`name.ilike.%${safe}%,code.ilike.%${safe}%`)
        .order("code")
        .limit(5),
    ]);
    const hits: SearchHit[] = [
      ...(students.data ?? []).map((s) => ({ kind: "student" as const, id: s.id!, title: s.full_name ?? "", subtitle: s.phone, level: s.current_level })),
      ...(groups.data ?? []).map((g) => ({ kind: "group" as const, id: g.id!, title: `${g.code} · ${g.name}`, subtitle: null, level: g.cefr_level })),
    ];
    return ok(hits);
  });
}
