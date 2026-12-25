import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Archive, ArchiveRestore, ClipboardCheck, ArrowRight, GitCompare, Pencil, Plus } from "lucide-react";
import { ConfirmButton } from "@/components/data/confirm-button";
import { EmptyState } from "@/components/data/empty-state";
import { LevelTrack } from "@/components/data/level-track";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { PlannedSection } from "@/components/layout/planned-section";
import { TabLinks } from "@/components/layout/tab-links";
import { Button } from "@/components/ui/button";
import { AssessmentTable } from "@/features/assessments/assessment-table";
import { EnrollmentTable } from "@/features/enrollments/enrollment-table";
import { PlanTable } from "@/features/plans/plan-table";
import { StudentStatement } from "@/features/finance/student-statement";
import { StudentSessions } from "@/features/sessions/student-sessions";
import { setStudentArchived } from "@/features/students/actions";
import { ContactsCard, type ContactLink } from "@/features/students/contacts-card";
import type { Locale } from "@/i18n/config";
import { ageFrom, formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import { requireStaff } from "@/server/auth/session";
import { str, type SearchParams } from "@/server/queries/common";
import { getStudentProfile } from "@/server/queries/students";

const TABS = [
  "overview",
  "assessments",
  "plans",
  "enrollments",
  "sessions",
  "progress",
  "payments",
  "notes",
] as const;
type Tab = (typeof TABS)[number];

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const profile = await getStudentProfile(id);
  return { title: profile?.student.full_name ?? "" };
}

export default async function StudentProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const profile = await getStudentProfile(id);
  if (!profile) notFound();

  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const { student, level, assessments, plans, enrollments, categories } = profile;
  const tabParam = str(sp.tab);
  const tab: Tab = (TABS as readonly string[]).includes(tabParam ?? "") ? (tabParam as Tab) : "overview";
  const base = `/students/${id}`;
  const archived = Boolean(student.archived_at);
  const age = ageFrom(student.date_of_birth);
  const activePlan = plans.find((p) => p.status === "active");
  const activeEnrollments = enrollments.filter((e) => e.status === "active");
  const categoryName = (cid: string | null) => {
    const c = categories.find((x) => x.id === cid);
    return c ? localizedName(c, locale) : "";
  };

  const contactLinks: ContactLink[] = profile.contacts
    .filter((l) => l.contacts)
    .map((l) => ({
      id: l.id,
      relationship: l.relationship,
      is_primary: l.is_primary,
      contact: {
        id: l.contacts!.id,
        full_name: l.contacts!.full_name,
        phone: l.contacts!.phone,
        email: l.contacts!.email,
        social_handle: l.contacts!.social_handle,
      },
      otherStudents: (l.contacts!.student_contacts ?? [])
        .map((sc) => sc.students)
        .filter((s): s is { id: string; full_name: string } => Boolean(s) && s!.id !== id),
    }));

  return (
    <div className="space-y-5">
      {archived && (
        <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {t("students.archivedBanner")}
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-[30px] leading-[1.15] font-semibold sm:text-[36px]">
            <bdi>{student.full_name}</bdi>
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <LevelBadge level={level?.cefr_level} />
            <StatusBadge tone={statusTone[student.status]}>
              {t(`enums.studentStatus.${student.status}`)}
            </StatusBadge>
            {age !== null && <span>{t("students.age", { age })}</span>}
            {student.school_grade && <span>{t("students.grade", { grade: student.school_grade })}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {!archived && (
            <Button size="sm" asChild>
              <Link href={`${base}/assessments/new`}>
                <ClipboardCheck aria-hidden />
                {t("assessments.new")}
              </Link>
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link href={`${base}/edit`}>
              <Pencil aria-hidden />
              {t("actions.edit")}
            </Link>
          </Button>
          {archived ? (
            <ConfirmButton
              label={t("actions.restore")}
              icon={<ArchiveRestore aria-hidden />}
              title={t("actions.restore")}
              description={student.full_name}
              confirmLabel={t("actions.restore")}
              action={setStudentArchived.bind(null, id, false)}
              successMessage={t("toast.restored")}
            />
          ) : (
            <ConfirmButton
              label={t("actions.archive")}
              icon={<Archive aria-hidden />}
              title={t("students.archiveTitle")}
              description={t("students.archiveBody")}
              confirmLabel={t("actions.archive")}
              action={setStudentArchived.bind(null, id, true)}
              successMessage={t("toast.archived")}
            />
          )}
        </div>
      </div>

      <TabLinks
        label={student.full_name}
        basePath={base}
        active={tab}
        tabs={[
          { key: "overview", label: t("students.tabs.overview") },
          { key: "assessments", label: t("students.tabs.assessments"), count: assessments.length },
          { key: "plans", label: t("students.tabs.plans"), count: plans.length },
          { key: "enrollments", label: t("students.tabs.enrollments"), count: enrollments.length },
          { key: "sessions", label: t("students.tabs.sessions") },
          { key: "progress", label: t("students.tabs.progress") },
          { key: "payments", label: t("students.tabs.payments") },
          { key: "notes", label: t("students.tabs.notes") },
        ]}
      />

      {tab === "overview" && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <section className="space-y-5 rounded-lg border bg-card p-5">
              <LevelTrack
                current={level?.cefr_level}
                target={activePlan?.target_cefr_level ?? assessments[0]?.target_cefr_level}
                label={t("plans.journey")}
                className="max-w-xl"
              />
              <div className="grid gap-4 border-t pt-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">{t("students.overview.currentLevel")}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <LevelBadge level={level?.cefr_level} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {level?.assessed_on
                      ? t("students.overview.lastAssessed", { date: formatDate(level.assessed_on, locale) })
                      : t("students.overview.notAssessed")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t("students.overview.activePlan")}</p>
                  {activePlan ? (
                    <Link
                      href={`/learning-plans/${activePlan.id}`}
                      className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
                    >
                      <LevelBadge level={activePlan.current_cefr_level} />
                      <ArrowRight className="size-3.5 text-muted-foreground rtl:rotate-180" aria-hidden />
                      <LevelBadge level={activePlan.target_cefr_level} />
                    </Link>
                  ) : (
                    <p className="mt-1.5 text-sm">{t("students.overview.noPlan")}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t("students.overview.activeEnrollments")}</p>
                  {activeEnrollments.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-sm">
                      {activeEnrollments.map((e) => (
                        <li key={e.id} className="flex flex-wrap items-center gap-1.5">
                          <span dir="auto">{categoryName(e.category_id)}</span>
                          <StatusBadge tone={e.delivery_type === "group" ? "info" : "brand"}>
                            {e.delivery_type === "group" && e.group_name
                              ? e.group_name
                              : t(`enums.deliveryType.${e.delivery_type}`)}
                          </StatusBadge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-sm">{t("students.none")}</p>
                  )}
                </div>
              </div>
            </section>

            {assessments[0]?.goals && (
              <section className="rounded-lg border bg-card p-5">
                <h2 className="panel-title text-[15px] leading-[22px] font-semibold">{t("students.overview.goals")}</h2>
                <p className="mt-2 text-sm whitespace-pre-line" dir="auto">
                  {assessments[0].goals}
                </p>
              </section>
            )}

            <ContactsCard studentId={id} links={contactLinks} />
          </div>

          <section className="rounded-lg border bg-card p-5" aria-labelledby="details-heading">
            <h2 id="details-heading" className="panel-title text-[15px] leading-[22px] font-semibold">
              {t("students.overview.details")}
            </h2>
            <dl className="mt-2 divide-y text-sm">
              {[
                [t("students.fields.phone"), student.phone, "ltr"],
                [t("students.fields.email"), student.email, "ltr"],
                [t("students.fields.socialHandle"), student.social_handle, "ltr"],
                [t("students.fields.dateOfBirth"), formatDate(student.date_of_birth, locale), "auto"],
                [
                  t("students.fields.gender"),
                  student.gender ? t(`enums.gender.${student.gender}`) : null,
                  "auto",
                ],
                [t("students.fields.address"), student.address, "auto"],
                [
                  t("students.fields.registrationDate"),
                  formatDate(student.registration_date, locale),
                  "auto",
                ],
              ].map(([label, value, dir]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-end font-medium break-all" dir={(dir as "ltr" | "auto") ?? "auto"}>
                    {value || <span className="font-normal text-muted-foreground">—</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}

      {tab === "assessments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {assessments.length >= 2 && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`${base}/assessments/compare`}>
                  <GitCompare aria-hidden />
                  {t("actions.compare")}
                </Link>
              </Button>
            )}
            {!archived && (
              <Button size="sm" asChild>
                <Link href={`${base}/assessments/new`}>
                  <Plus aria-hidden />
                  {t("assessments.new")}
                </Link>
              </Button>
            )}
          </div>
          {assessments.length === 0 ? (
            <EmptyState title={t("assessments.empty")} description={t("assessments.free")} />
          ) : (
            <AssessmentTable
              rows={assessments.map((a) => ({ ...a, student_name: null }))}
              showStudent={false}
            />
          )}
        </div>
      )}

      {tab === "plans" && (
        <div className="space-y-4">
          {!archived && (
            <div className="flex justify-end">
              <Button size="sm" asChild>
                <Link
                  href={`${base}/learning-plans/new${assessments[0] ? `?assessment=${assessments[0].id}` : ""}`}
                >
                  <Plus aria-hidden />
                  {t("plans.new")}
                </Link>
              </Button>
            </div>
          )}
          {plans.length === 0 ? (
            <EmptyState title={t("plans.empty")} description={t("plans.emptyBody")} />
          ) : (
            <PlanTable rows={plans.map((p) => ({ ...p, student_name: null }))} showStudent={false} />
          )}
        </div>
      )}

      {tab === "enrollments" && (
        <div className="space-y-4">
          {!archived && (
            <div className="flex justify-end">
              <Button size="sm" asChild>
                <Link href={`${base}/enrollments/new`}>
                  <Plus aria-hidden />
                  {t("enrollments.new")}
                </Link>
              </Button>
            </div>
          )}
          {enrollments.length === 0 ? (
            <EmptyState title={t("enrollments.empty")} />
          ) : (
            <EnrollmentTable rows={enrollments} showStudent={false} />
          )}
        </div>
      )}

      {tab === "sessions" && (
        <StudentSessions
          studentId={id}
          archived={archived}
          individualEnrollments={enrollments
            .filter((e) => e.delivery_type === "individual" && !e.archived_at && (e.status === "active" || e.status === "pending"))
            .map((e) => ({ id: e.id!, label: categoryName(e.category_id) }))}
        />
      )}
      {tab === "progress" && <PlannedSection phase={6} />}
      {tab === "payments" && <StudentStatement studentId={id} studentName={student.full_name} />}

      {tab === "notes" && (
        <section className="rounded-lg border bg-card p-5">
          {student.notes ? (
            <p className="text-sm whitespace-pre-line" dir="auto">
              {student.notes}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("students.noNotes")}</p>
          )}
          <Button variant="outline" size="sm" className="mt-4" asChild>
            <Link href={`${base}/edit`}>
              <Pencil aria-hidden />
              {t("actions.edit")}
            </Link>
          </Button>
        </section>
      )}
    </div>
  );
}
