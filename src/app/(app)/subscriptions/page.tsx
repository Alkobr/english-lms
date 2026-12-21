import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { PlannedSection } from "@/components/layout/planned-section";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.subscriptions");
  return { title: t("title") };
}

export default async function Page() {
  const t = await getTranslations("pages.subscriptions");
  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <PlannedSection phase={5} module="subscriptions" />
    </div>
  );
}
