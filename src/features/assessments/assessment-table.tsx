import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { LevelBadge } from "@/components/data/status-badge";
import { TableFrame } from "@/components/data/table-frame";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { directionOf, type Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { cefrDelta, type CefrLevel } from "@/lib/enums";
import { cn } from "@/lib/utils";

type Row = {
  id: string;
  student_id: string;
  student_name: string | null;
  assessed_on: string;
  kind: string;
  cefr_level: string;
  target_cefr_level: string | null;
  weaknesses?: string | null;
  improvement_areas?: string | null;
  previous_level?: string | null;
};

/** First line of a free-text note, for a one-line table cell. */
function firstLine(text: string | null | undefined): string | null {
  const line = text?.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
  return line ?? null;
}

export async function AssessmentTable({ rows, showStudent = true, detailed = false }: { rows: Row[]; showStudent?: boolean; detailed?: boolean }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  const Arrow = directionOf(locale) === "rtl" ? ArrowLeft : ArrowRight;

  const change = (a: Row) => {
    if (!a.previous_level) return <span className="text-muted-foreground">{t("assessments.firstAssessment")}</span>;
    const d = cefrDelta(a.previous_level as CefrLevel, a.cefr_level as CefrLevel);
    return (
      <span className="inline-flex items-center gap-1.5">
        <LevelBadge level={a.previous_level} />
        <Arrow className="size-3.5 text-muted-foreground" aria-hidden />
        <LevelBadge level={a.cefr_level} />
        <span className={cn("text-[13px]", d > 0 ? "text-success" : d < 0 ? "text-danger" : "text-muted-foreground")}>
          {d > 0 ? t("assessments.levelUp", { n: d }) : d < 0 ? t("assessments.levelDown", { n: -d }) : t("assessments.levelSame")}
        </span>
      </span>
    );
  };

  return (
    <TableFrame>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("assessments.columns.date")}</TableHead>
            {showStudent && <TableHead>{t("assessments.columns.student")}</TableHead>}
            <TableHead>{t("assessments.columns.level")}</TableHead>
            <TableHead>{t("assessments.columns.target")}</TableHead>
            {detailed && <TableHead className="hidden lg:table-cell">{t("assessments.levelChange")}</TableHead>}
            {detailed && <TableHead className="hidden xl:table-cell">{t("assessments.columns.needs")}</TableHead>}
            <TableHead className="hidden sm:table-cell">{t("assessments.columns.kind")}</TableHead>
            {detailed && (
              <TableHead className="w-0">
                <span className="sr-only">{t("assessments.columns.actions")}</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((a) => {
            const needs = firstLine(a.weaknesses) ?? firstLine(a.improvement_areas);
            return (
              <TableRow key={a.id}>
                <TableCell className="tabular-nums">
                  <Link href={`/assessments/${a.id}`} className="font-medium hover:underline">
                    {formatDate(a.assessed_on, locale)}
                  </Link>
                </TableCell>
                {showStudent && (
                  <TableCell>
                    <Link href={`/students/${a.student_id}`} className="font-medium hover:underline" dir="auto">
                      {a.student_name}
                    </Link>
                  </TableCell>
                )}
                <TableCell>
                  <LevelBadge level={a.cefr_level} />
                </TableCell>
                <TableCell>
                  <LevelBadge level={a.target_cefr_level} />
                </TableCell>
                {detailed && <TableCell className="hidden lg:table-cell">{change(a)}</TableCell>}
                {detailed && (
                  <TableCell className="hidden max-w-64 xl:table-cell">
                    {needs ? (
                      <span className="block truncate text-muted-foreground" dir="auto" title={needs}>
                        {needs}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                )}
                <TableCell className="hidden text-muted-foreground sm:table-cell">{t(`enums.assessmentKind.${a.kind}`)}</TableCell>
                {detailed && (
                  <TableCell className="text-end">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/assessments/${a.id}`}>{t("actions.view")}</Link>
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableFrame>
  );
}
