import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { StudentForm } from "@/features/students/student-form";
import { EDITABLE_STUDENT_STATUSES } from "@/features/students/schemas";
import { requireStaff } from "@/server/auth/session";
import { getStudent } from "@/server/queries/students";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("students");
  return { title: t("edit") };
}

export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const student = await getStudent(id);
  if (!student) notFound();
  const t = await getTranslations("students");
  const status = (EDITABLE_STUDENT_STATUSES as readonly string[]).includes(student.status)
    ? (student.status as (typeof EDITABLE_STUDENT_STATUSES)[number])
    : "inactive";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("edit")} description={student.full_name} />
      <StudentForm student={{ ...student, status }} />
    </div>
  );
}
