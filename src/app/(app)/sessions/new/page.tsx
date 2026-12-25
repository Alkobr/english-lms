import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { SessionForm } from "@/features/sessions/session-form";
import type { Locale } from "@/i18n/config";
import { businessToday, ISO_DATE } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/server/auth/session";
import { str, type SearchParams } from "@/server/queries/common";
import { sessionFormOptions } from "@/server/queries/sessions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sessions");
  return { title: t("new") };
}

export default async function NewSessionPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const opts = await sessionFormOptions();
  const supabase = await createClient();
  const { data: settings } = await supabase.from("app_settings").select("default_session_minutes").maybeSingle();
  const date = str(sp.date);
  const enrollment = str(sp.enrollment);
  const group = str(sp.group);
  const student = str(sp.student);

  const individual = t("sessions.form.individuals");
  const groupsLabel = t("sessions.form.groups");
  const targetOptions = [
    ...opts.enrollments.map((e) => ({
      value: `e:${e.id}`,
      label: e.student_name ?? "",
      hint: localizedName({ name_en: e.category_name_en, name_ar: e.category_name_ar }, locale),
      group: individual,
    })),
    ...opts.groups.map((g) => ({ value: `g:${g.id}`, label: `${g.code} · ${g.name}`, group: groupsLabel })),
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title={t("sessions.new")} description={t("sessions.form.description")} />
      <SessionForm
        targetOptions={targetOptions}
        studentOptions={opts.students.map((s) => ({ value: s.id, label: s.full_name }))}
        defaults={{
          date: date && ISO_DATE.test(date) ? date : businessToday(),
          time: str(sp.time),
          session_type: str(sp.type) ?? (student ? "assessment" : undefined),
          target: enrollment ? `e:${enrollment}` : group ? `g:${group}` : undefined,
          student_id: student,
        }}
        defaultDuration={settings?.default_session_minutes ?? 60}
        cancelHref="/sessions"
      />
    </div>
  );
}
