import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { EnrollmentForm } from "@/features/enrollments/enrollment-form";
import { enrollmentFormOptions } from "@/features/enrollments/enrollment-options";
import { requireStaff } from "@/server/auth/session";
import { str, type SearchParams } from "@/server/queries/common";
import { getStudent } from "@/server/queries/students";

export default async function NewEnrollmentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const student = await getStudent(id);
  if (!student) notFound();
  const t = await getTranslations("enrollments");
  const opts = await enrollmentFormOptions(id);
  // Link the plan Mohammed came from, otherwise the student's active plan (he can change it).
  const plan = opts.plans.find((p) => p.id === str(sp.plan)) ?? opts.plans.find((p) => p.status === "active");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={t("new")} description={student.full_name} />
      <EnrollmentForm
        studentId={id}
        enrollment={{
          id: null,
          category_id: null,
          delivery_type: null,
          learning_plan_id: plan?.id ?? null,
          enrolled_on: null,
          starts_on: null,
          ends_on: null,
          status: "pending",
          default_duration_minutes: null,
          notes: null,
        }}
        categoryOptions={opts.categoryOptions}
        planOptions={opts.planOptions}
        groupOptions={opts.groupOptions}
        cancelHref={`/students/${id}?tab=enrollments`}
      />
    </div>
  );
}
