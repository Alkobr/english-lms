import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { AssessmentForm } from "@/features/assessments/assessment-form";
import { requireStaff } from "@/server/auth/session";
import { studentAssessments } from "@/server/queries/assessments";
import { getStudent } from "@/server/queries/students";

export default async function NewAssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const [student, previous] = await Promise.all([getStudent(id), studentAssessments(id)]);
  if (!student) notFound();
  const t = await getTranslations("assessments");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("new")} description={student.full_name} />
      <AssessmentForm studentId={id} isFirst={previous.length === 0} />
    </div>
  );
}
