import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { StudentForm } from "@/features/students/student-form";
import { requireStaff } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("students");
  return { title: t("new") };
}

export default async function NewStudentPage() {
  await requireStaff();
  const t = await getTranslations("students");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("new")} />
      <StudentForm />
    </div>
  );
}
