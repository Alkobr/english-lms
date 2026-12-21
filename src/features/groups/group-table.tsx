import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LevelBadge, StatusBadge, statusTone } from "@/components/data/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Locale } from "@/i18n/config";
import { localizedName } from "@/lib/i18n-options";
import type { Database } from "@/types/database";

type Row = Database["public"]["Views"]["group_list"]["Row"];

export async function GroupTable({ rows }: { rows: Row[] }) {
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead>{t("groups.columns.group")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("groups.columns.category")}</TableHead>
            <TableHead>{t("groups.columns.level")}</TableHead>
            <TableHead>{t("groups.columns.members")}</TableHead>
            <TableHead>{t("groups.columns.status")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((g) => (
            <TableRow key={g.id}>
              <TableCell>
                <Link href={`/courses/groups/${g.id}`} className="font-medium hover:underline">
                  <span dir="ltr">{g.code}</span> · <span dir="auto">{g.name}</span>
                </Link>
              </TableCell>
              <TableCell className="hidden sm:table-cell">{localizedName({ name_en: g.category_name_en, name_ar: g.category_name_ar }, locale)}</TableCell>
              <TableCell><LevelBadge level={g.cefr_level} /></TableCell>
              <TableCell className="tabular-nums">{g.current_members ?? 0}</TableCell>
              <TableCell>
                {g.status && <StatusBadge tone={statusTone[g.status] ?? "neutral"}>{t(`enums.groupStatus.${g.status}`)}</StatusBadge>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
