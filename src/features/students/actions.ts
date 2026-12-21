"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { runAction } from "@/server/actions/run";
import { dbErrorKey } from "@/server/db-errors";
import { contactLinkSchema, studentCreateSchema, studentUpdateSchema } from "./schemas";

export async function createStudent(input: unknown) {
  return runAction(studentCreateSchema, input, async (data) => {
    const supabase = await createClient();

    // Non-blocking duplicate check (same name and same phone).
    if (!data.confirm_duplicate && data.phone) {
      const { data: dupes } = await supabase
        .from("students")
        .select("id")
        .ilike("full_name", data.full_name)
        .eq("phone", data.phone)
        .is("archived_at", null)
        .limit(1);
      if (dupes && dupes.length > 0) return fail("possibleDuplicate");
    }

    const { data: student, error } = await supabase
      .from("students")
      .insert({
        full_name: data.full_name,
        phone: data.phone,
        email: data.email,
        social_handle: data.social_handle,
        date_of_birth: data.date_of_birth,
        gender: data.gender,
        address: data.address,
        school_grade: data.school_grade,
        registration_date: data.registration_date,
        status: data.status,
        notes: data.notes,
      })
      .select("id")
      .single();
    if (error || !student) return fail(dbErrorKey(error));

    if (data.guardian_name && (data.guardian_phone || data.guardian_name)) {
      const contactId = await findOrCreateContact(supabase, {
        full_name: data.guardian_name,
        phone: data.guardian_phone,
      });
      if (contactId) {
        await supabase.from("student_contacts").insert({
          student_id: student.id,
          contact_id: contactId,
          relationship: data.guardian_relationship ?? "guardian",
          is_primary: true,
        });
      }
    }

    revalidatePath("/students");
    return ok({ id: student.id });
  });
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Reuses a saved contact with the same phone so siblings share one guardian record. */
async function findOrCreateContact(
  supabase: Supabase,
  c: { full_name: string; phone: string | null; email?: string | null; social_handle?: string | null },
): Promise<string | null> {
  if (c.phone) {
    const { data: existing } = await supabase
      .from("contacts")
      .select("id")
      .eq("phone", c.phone)
      .is("archived_at", null)
      .limit(1)
      .maybeSingle();
    if (existing) return existing.id;
  }
  if (!c.phone && !c.email && !c.social_handle) return null;
  const { data: created } = await supabase
    .from("contacts")
    .insert({ full_name: c.full_name, phone: c.phone, email: c.email ?? null, social_handle: c.social_handle ?? null })
    .select("id")
    .single();
  return created?.id ?? null;
}

export async function updateStudent(input: unknown) {
  return runAction(studentUpdateSchema, input, async ({ id, ...data }) => {
    const supabase = await createClient();
    const { error } = await supabase.from("students").update(data).eq("id", id);
    if (error) return fail(dbErrorKey(error));
    revalidatePath("/students");
    revalidatePath(`/students/${id}`);
    return ok({ id });
  });
}

const idSchema = z.object({ id: z.uuid() });

export async function setStudentArchived(id: string, archived: boolean) {
  return runAction(idSchema.extend({ archived: z.boolean() }), { id, archived }, async ({ id, archived }) => {
    const supabase = await createClient();
    const { error } = await supabase
      .from("students")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", id);
    if (error) return fail(dbErrorKey(error));
    revalidatePath("/students");
    revalidatePath(`/students/${id}`);
    return ok();
  });
}

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export async function linkContact(input: unknown) {
  return runAction(contactLinkSchema, input, async (data) => {
    const supabase = await createClient();
    let contactId = data.contact_id;
    if (!contactId) {
      contactId = await findOrCreateContact(supabase, {
        full_name: data.full_name!,
        phone: data.phone,
        email: data.email,
        social_handle: data.social_handle,
      });
      if (!contactId) return fail("generic");
    }
    if (data.is_primary) {
      await supabase.from("student_contacts").update({ is_primary: false }).eq("student_id", data.student_id);
    }
    const { error } = await supabase.from("student_contacts").insert({
      student_id: data.student_id,
      contact_id: contactId,
      relationship: data.relationship,
      is_primary: data.is_primary,
    });
    if (error) return fail(dbErrorKey(error));
    revalidatePath(`/students/${data.student_id}`);
    return ok();
  });
}

export async function unlinkContact(linkId: string) {
  return runAction(idSchema, { id: linkId }, async ({ id }) => {
    const supabase = await createClient();
    const { data: link } = await supabase.from("student_contacts").select("student_id").eq("id", id).maybeSingle();
    const { error } = await supabase.from("student_contacts").delete().eq("id", id);
    if (error) return fail(dbErrorKey(error));
    if (link) revalidatePath(`/students/${link.student_id}`);
    return ok();
  });
}

export async function makePrimaryContact(linkId: string) {
  return runAction(idSchema, { id: linkId }, async ({ id }) => {
    const supabase = await createClient();
    const { data: link } = await supabase.from("student_contacts").select("student_id").eq("id", id).maybeSingle();
    if (!link) return fail("notFound");
    await supabase.from("student_contacts").update({ is_primary: false }).eq("student_id", link.student_id);
    const { error } = await supabase.from("student_contacts").update({ is_primary: true }).eq("id", id);
    if (error) return fail(dbErrorKey(error));
    revalidatePath(`/students/${link.student_id}`);
    return ok();
  });
}

export type ContactSearchResult = { id: string; full_name: string; phone: string | null; sharedWith: string[] };

/** Search saved contacts to link an existing guardian (e.g. a sibling's parent). */
export async function searchContacts(query: string): Promise<ContactSearchResult[]> {
  const result = await runAction(z.object({ q: z.string().trim().min(2).max(60) }), { q: query }, async ({ q }) => {
    const supabase = await createClient();
    const safe = q.replace(/[%_,()\\*]/g, " ").trim();
    const { data } = await supabase
      .from("contacts")
      .select("id, full_name, phone, student_contacts(students(full_name))")
      .is("archived_at", null)
      .or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%`)
      .order("full_name")
      .limit(8);
    const rows: ContactSearchResult[] = (data ?? []).map((c) => ({
      id: c.id,
      full_name: c.full_name,
      phone: c.phone,
      sharedWith: (c.student_contacts ?? []).map((sc) => sc.students?.full_name).filter((n): n is string => Boolean(n)),
    }));
    return ok(rows);
  });
  return result.ok ? (result.data ?? []) : [];
}
