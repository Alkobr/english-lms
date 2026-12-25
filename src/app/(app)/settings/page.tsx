import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { CategoriesSection } from "@/features/categories/categories-section";
import { createClient } from "@/lib/supabase/server";
import { CalendarSyncPanel } from "@/features/calendar-sync/sync-panel";
import { requireStaff } from "@/server/auth/session";
import { str, type SearchParams } from "@/server/queries/common";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.settings");
  return { title: t("title") };
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const calendarResult = str((await searchParams).calendar);
  const t = await getTranslations();
  const locale = await getLocale();
  const supabase = await createClient();

  const [settingsRes, categoriesRes, methodsRes, usageRes] = await Promise.all([
    supabase.from("app_settings").select("*").maybeSingle(),
    supabase.from("course_categories").select("id, code, name_en, name_ar, sort_order, is_active").order("sort_order"),
    supabase.from("payment_methods").select("id, name_en, name_ar, is_active").order("sort_order"),
    supabase.from("category_usage").select("category_id, usage_count"),
  ]);
  const usage = new Map((usageRes.data ?? []).map((u) => [u.category_id, u.usage_count ?? 0]));
  const categories = (categoriesRes.data ?? []).map((c) => ({ ...c, usage: usage.get(c.id) ?? 0 }));
  const settings = settingsRes.data;
  const name = (row: { name_en: string; name_ar: string }) => (locale === "ar" ? row.name_ar : row.name_en);

  return (
    <div className="space-y-6">
      <PageHeader title={t("pages.settings.title")} description={t("pages.settings.description")} />

      <div className="grid gap-6 lg:grid-cols-2">
        <CalendarSyncPanel result={calendarResult} />

        <section className="rounded-lg border bg-card p-5" aria-labelledby="general-heading">
          <h2 id="general-heading" className="panel-title text-[15px] leading-[22px] font-semibold">{t("settings.general")}</h2>
          {settings && (
            <dl className="mt-2 divide-y">
              <Row label={t("settings.timeZone")} value={<span dir="ltr">{settings.time_zone}</span>} />
              <Row label={t("settings.currency")} value={<span dir="ltr">{settings.default_currency}</span>} />
              <Row label={t("settings.sessionLength")} value={t("settings.minutes", { count: settings.default_session_minutes })} />
              <Row label={t("settings.graceDays")} value={<span className="tabular-nums">{settings.overdue_grace_days}</span>} />
            </dl>
          )}
        </section>

        <CategoriesSection categories={categories} />

        {[{ id: "methods", title: t("settings.paymentMethods"), rows: methodsRes.data ?? [] }].map((list) => (
          <section key={list.id} className="rounded-lg border bg-card p-5" aria-labelledby={`${list.id}-heading`}>
            <h2 id={`${list.id}-heading`} className="panel-title text-[15px] leading-[22px] font-semibold">{list.title}</h2>
            <ul className="mt-2 divide-y">
              {list.rows.map((row) => (
                <li key={row.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span dir="auto">{name(row)}</span>
                  <Badge variant={row.is_active ? "secondary" : "outline"}>
                    {row.is_active ? t("settings.active") : t("settings.inactive")}
                  </Badge>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">{t("settings.methodsLater")}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
