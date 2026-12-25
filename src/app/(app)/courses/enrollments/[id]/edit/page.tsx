import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Archive } from "lucide-react";
import { ConfirmButton } from "@/components/data/confirm-button";
import { PageHeader } from "@/components/layout/page-header";
import { setEnrollmentArchived } from "@/features/enrollments/actions";
import { EnrollmentForm } from "@/features/enrollments/enrollment-form";
import { EnrollmentPricePanel } from "@/features/finance/enrollment-price-panel";
import { enrollmentFormOptions } from "@/features/enrollments/enrollment-options";
import { SchedulePanel } from "@/features/sessions/schedule-panel";
import { requireStaff } from "@/server/auth/session";
import { defaultSessionMinutes } from "@/server/queries/sessions";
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
      {!e.archived_at && <EnrollmentPricePanel enrollmentId={e.id} startsOn={e.starts_on ?? e.enrolled_on} />}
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
      {e.delivery_type === "individual" && !e.archived_at && (
        <SchedulePanel
          enrollmentId={e.id}
          defaultDuration={e.default_duration_minutes ?? (await defaultSessionMinutes())}
          defaultFrom={e.starts_on}
          canAdd={e.status === "active" || e.status === "pending"}
          inactiveHint={e.status !== "active" ? t("sessions.schedule.enrollmentInactive") : undefined}
        />
      )}
      {e.delivery_type === "group" && (
        <p className="rounded-lg border border-dashed bg-card p-4 text-sm text-muted-foreground">
          {t("sessions.schedule.groupEnrollmentHint")}
        </p>
      )}
    </div>
  );
}
