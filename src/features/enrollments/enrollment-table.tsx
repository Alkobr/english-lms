import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Pencil } from "lucide-react";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Locale } from "@/i18n/config";
import { formatDate } from "@/lib/dates";
import { localizedName } from "@/lib/i18n-options";
import type { Database } from "@/types/database";

type Row = Database["public"]["Views"]["enrollment_list"]["Row"];

export async function EnrollmentTable({ rows, showStudent = true }: { rows: Row[]; showStudent?: boolean }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            {showStudent && <TableHead>{t("enrollments.columns.student")}</TableHead>}
            <TableHead>{t("enrollments.columns.category")}</TableHead>
            <TableHead>{t("enrollments.columns.type")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("enrollments.columns.group")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("enrollments.columns.start")}</TableHead>
            <TableHead>{t("enrollments.columns.status")}</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">{t("actions.edit")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((e) => (
            <TableRow key={e.id}>
              {showStudent && (
                <TableCell>
                  <Link href={`/students/${e.student_id}?tab=enrollments`} className="inline-flex items-center gap-2 font-medium hover:underline" dir="auto">
                    {e.student_name}
                    <LevelBadge level={e.student_level} />
                  </Link>
                </TableCell>
              )}
              <TableCell>{localizedName({ name_en: e.category_name_en, name_ar: e.category_name_ar }, locale)}</TableCell>
              <TableCell>{e.delivery_type ? t(`enums.deliveryType.${e.delivery_type}`) : "—"}</TableCell>
              <TableCell className="hidden md:table-cell">
                {e.group_id ? (
                  <Link href={`/courses/groups/${e.group_id}`} className="hover:underline" dir="auto">
                    {e.group_code} · {e.group_name}
                  </Link>
                ) : e.delivery_type === "group" ? (
                  <span className="text-muted-foreground">{t("enrollments.noGroup")}</span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                {formatDate(e.starts_on ?? e.enrolled_on, locale)}
              </TableCell>
              <TableCell>
                {e.status && <StatusBadge tone={statusTone[e.status] ?? "neutral"}>{t(`enums.enrollmentStatus.${e.status}`)}</StatusBadge>}
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" className="size-8" asChild>
                  <Link href={`/courses/enrollments/${e.id}/edit`} aria-label={t("enrollments.edit")}>
                    <Pencil aria-hidden />
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
