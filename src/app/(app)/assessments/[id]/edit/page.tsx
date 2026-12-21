import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { AssessmentForm } from "@/features/assessments/assessment-form";
import { requireStaff } from "@/server/auth/session";
import { getAssessment } from "@/server/queries/assessments";

export default async function EditAssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const a = await getAssessment(id);
  if (!a) notFound();
  const t = await getTranslations("assessments");
  const { students, ...assessment } = a;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("edit")} description={students?.full_name ?? undefined} />
      <AssessmentForm studentId={a.student_id} assessment={assessment} />
    </div>
  );
}
