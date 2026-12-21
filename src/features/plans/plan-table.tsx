import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";

type Row = {
  id: string;
  student_id: string;
  student_name: string | null;
  current_cefr_level: string | null;
  target_cefr_level: string | null;
  estimated_weeks: number | null;
  estimated_sessions: number | null;
  status: string;
  created_at: string;
  category_name?: string | null;
};

export async function PlanTable({ rows, showStudent = true }: { rows: Row[]; showStudent?: boolean }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {showStudent && <TableHead>{t("plans.columns.student")}</TableHead>}
            <TableHead>{t("plans.columns.levels")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("plans.columns.estimate")}</TableHead>
            <TableHead>{t("plans.columns.status")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("plans.columns.created")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id}>
              {showStudent && (
                <TableCell>
                  <Link href={`/students/${p.student_id}`} className="font-medium hover:underline" dir="auto">
                    {p.student_name}
                  </Link>
                </TableCell>
              )}
              <TableCell>
                <Link href={`/learning-plans/${p.id}`} className="inline-flex items-center gap-1.5 hover:underline">
                  <LevelBadge level={p.current_cefr_level} />
                  <ArrowRight className="size-3.5 text-muted-foreground rtl:rotate-180" aria-hidden />
                  <LevelBadge level={p.target_cefr_level} />
                </Link>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">
                {[
                  p.estimated_weeks != null ? t("plans.weeks", { n: p.estimated_weeks }) : null,
                  p.estimated_sessions != null ? t("plans.sessions", { n: p.estimated_sessions }) : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </TableCell>
              <TableCell>
                <StatusBadge tone={statusTone[p.status] ?? "neutral"}>{t(`enums.planStatus.${p.status}`)}</StatusBadge>
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                {formatDate(p.created_at.slice(0, 10), locale)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
