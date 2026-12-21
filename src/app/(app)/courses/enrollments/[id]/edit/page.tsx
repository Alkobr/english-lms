import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Archive } from "lucide-react";
import { ConfirmButton } from "@/components/data/confirm-button";
import { PageHeader } from "@/components/layout/page-header";
import { setEnrollmentArchived } from "@/features/enrollments/actions";
import { EnrollmentForm } from "@/features/enrollments/enrollment-form";
import { enrollmentFormOptions } from "@/features/enrollments/enrollment-options";
import { requireStaff } from "@/server/auth/session";
import { getEnrollment } from "@/server/queries/enrollments";

export default async function EditEnrollmentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const e = await getEnrollment(id);
  if (!e || !e.student_id || !e.id || !e.status) notFound();
  const t = await getTranslations();
  const opts = await enrollmentFormOptions(e.student_id, e.category_id);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={t("enrollments.edit")}
        description={e.student_name ?? undefined}
        actions={
          !e.archived_at && (
            <ConfirmButton
              label={t("actions.archive")}
              icon={<Archive aria-hidden />}
              title={t("enrollments.archiveTitle")}
              description={t("enrollments.archiveBody")}
              confirmLabel={t("actions.archive")}
              action={setEnrollmentArchived.bind(null, e.id, true)}
              successMessage={t("toast.archived")}
              redirectTo={`/students/${e.student_id}?tab=enrollments`}
            />
          )
        }
      />
      <EnrollmentForm
        studentId={e.student_id}
        enrollment={{
          id: e.id,
          category_id: e.category_id,
          delivery_type: e.delivery_type,
          learning_plan_id: e.learning_plan_id,
          enrolled_on: e.enrolled_on,
          starts_on: e.starts_on,
          ends_on: e.ends_on,
          status: e.status,
          default_duration_minutes: e.default_duration_minutes,
          notes: e.notes,
        }}
        categoryOptions={opts.categoryOptions}
        planOptions={opts.planOptions}
        cancelHref={`/students/${e.student_id}?tab=enrollments`}
      />
    </div>
  );
}
