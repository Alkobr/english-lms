import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LevelBadge } from "@/components/data/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";

type Row = {
  id: string;
  student_id: string;
  student_name: string | null;
  assessed_on: string;
  kind: string;
  cefr_level: string;
  target_cefr_level: string | null;
};

export async function AssessmentTable({ rows, showStudent = true }: { rows: Row[]; showStudent?: boolean }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead>{t("assessments.columns.date")}</TableHead>
            {showStudent && <TableHead>{t("assessments.columns.student")}</TableHead>}
            <TableHead>{t("assessments.columns.level")}</TableHead>
            <TableHead>{t("assessments.columns.target")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("assessments.columns.kind")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((a) => (
            <TableRow key={a.id}>
              <TableCell className="tabular-nums">
                <Link href={`/assessments/${a.id}`} className="font-medium hover:underline">
                  {formatDate(a.assessed_on, locale)}
                </Link>
              </TableCell>
              {showStudent && (
                <TableCell>
                  <Link href={`/students/${a.student_id}`} className="hover:underline" dir="auto">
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
              <TableCell className="hidden text-muted-foreground sm:table-cell">{t(`enums.assessmentKind.${a.kind}`)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
