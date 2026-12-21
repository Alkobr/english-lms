import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { LevelBadge, StatusBadge } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { cefrDelta } from "@/lib/enums";
import { requireStaff } from "@/server/auth/session";
import { studentAssessments } from "@/server/queries/assessments";
import { str, type SearchParams } from "@/server/queries/common";
import { getStudent } from "@/server/queries/students";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("assessments");
  return { title: t("compareTitle") };
}

export default async function CompareAssessmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const [student, all] = await Promise.all([getStudent(id), studentAssessments(id)]);
  if (!student) notFound();
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;

  if (all.length < 2) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <PageHeader title={t("assessments.compareTitle")} description={student.full_name} />
        <EmptyState title={t("assessments.compareHint")} />
      </div>
    );
  }

  // Default: previous vs latest. Older one always on the start side.
  const pick = (key: string, fallback: number) => all.find((a) => a.id === str(sp[key])) ?? all[fallback];
  let a = pick("a", 1);
  let b = pick("b", 0);
  if (a.assessed_on > b.assessed_on) [a, b] = [b, a];
  const delta = cefrDelta(a.cefr_level, b.cefr_level);

  const rows: [string, string | null, string | null][] = [
    [t("assessments.fields.strengths"), a.strengths, b.strengths],
    [t("assessments.fields.weaknesses"), a.weaknesses, b.weaknesses],
    [t("assessments.fields.improvementAreas"), a.improvement_areas, b.improvement_areas],
    [t("assessments.fields.goals"), a.goals, b.goals],
    [t("assessments.fields.recommendations"), a.recommendations, b.recommendations],
  ];

  const picker = (name: "a" | "b", current: string) => (
    <div className="flex flex-wrap gap-1">
      {all.map((x) => {
        const other = name === "a" ? b.id : a.id;
        const qs = new URLSearchParams({ a: name === "a" ? x.id : other, b: name === "b" ? x.id : other });
        if (x.id === other) {
          return (
            <Button key={x.id} size="sm" variant="outline" disabled>
              <span className="tabular-nums">{formatDate(x.assessed_on, locale)}</span>
              <span dir="ltr" className="font-mono text-xs">{x.cefr_level}</span>
            </Button>
          );
        }
        return (
          <Button key={x.id} size="sm" variant={x.id === current ? "default" : "outline"} asChild>
            <Link href={`/students/${id}/assessments/compare?${qs.toString()}`} aria-current={x.id === current ? "true" : undefined}>
              <span className="tabular-nums">{formatDate(x.assessed_on, locale)}</span>
              <span dir="ltr" className="font-mono text-xs">{x.cefr_level}</span>
            </Link>
          </Button>
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title={t("assessments.compareTitle")} description={student.full_name} />

      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <section className="space-y-3 rounded-lg border bg-card p-4">
          {picker("a", a.id)}
          <div className="flex items-center gap-2 text-sm">
            <LevelBadge level={a.cefr_level} />
            <span className="text-muted-foreground tabular-nums">{formatDate(a.assessed_on, locale)}</span>
          </div>
        </section>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="text-xs text-muted-foreground">{t("assessments.levelChange")}</span>
          {delta > 0 ? (
            <StatusBadge tone="success">
              <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
              {t("assessments.levelUp", { n: delta })}
            </StatusBadge>
          ) : delta < 0 ? (
            <StatusBadge tone="danger">
              <ArrowDownRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
              {t("assessments.levelDown", { n: -delta })}
            </StatusBadge>
          ) : (
            <StatusBadge tone="neutral">
              <Minus className="size-3.5" aria-hidden />
              {t("assessments.levelSame")}
            </StatusBadge>
          )}
        </div>
        <section className="space-y-3 rounded-lg border bg-card p-4">
          {picker("b", b.id)}
          <div className="flex items-center gap-2 text-sm">
            <LevelBadge level={b.cefr_level} />
            <span className="text-muted-foreground tabular-nums">{formatDate(b.assessed_on, locale)}</span>
          </div>
        </section>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">{t("assessments.compareTitle")}</caption>
          <tbody className="divide-y">
            {rows.map(([label, left, right]) => (
              <tr key={label} className="align-top">
                <th scope="row" className="w-40 bg-muted/40 p-3 text-start font-medium text-muted-foreground">{label}</th>
                <td className="w-1/2 p-3 whitespace-pre-line" dir="auto">{left || <span className="text-muted-foreground">—</span>}</td>
                <td className="w-1/2 border-s p-3 whitespace-pre-line" dir="auto">{right || <span className="text-muted-foreground">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
