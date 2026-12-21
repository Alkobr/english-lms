import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.dashboard");
  return { title: t("title") };
}

export default async function DashboardPage() {
  const staff = await requireStaff();
  const t = await getTranslations();

  return (
    <div className="space-y-6">
      <PageHeader title={t("pages.dashboard.title")} description={t("pages.dashboard.description")} />
      <section className="rounded-lg border bg-card p-6">
        <h2 className="text-xl leading-tight font-semibold">{t("empty.dashboardWelcome", { name: staff.fullName })}</h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">{t("empty.dashboardBody")}</p>
        <p className="mt-4 text-xs text-muted-foreground">{t("empty.comingIn", { phase: 7 })}</p>
      </section>
    </div>
  );
}
