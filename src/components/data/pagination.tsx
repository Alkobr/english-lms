import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Server-rendered pagination that keeps every other query parameter. */
export async function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const t = await getTranslations("list");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
    if (p > 1) qs.set("page", String(p));
    else qs.delete("page");
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <nav className="flex items-center justify-between gap-4 text-sm" aria-label={t("pagination")}>
      <p className="text-muted-foreground tabular-nums">{t("showing", { from, to, total })}</p>
      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={href(page - 1)} rel="prev">
              <ChevronLeft className="rtl:rotate-180" aria-hidden />
              <span>{t("previous")}</span>
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeft className="rtl:rotate-180" aria-hidden />
            <span>{t("previous")}</span>
          </Button>
        )}
        <span className="px-2 tabular-nums text-muted-foreground">
          {page} / {pages}
        </span>
        {page < pages ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={href(page + 1)} rel="next">
              <span>{t("next")}</span>
              <ChevronRight className="rtl:rotate-180" aria-hidden />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <span>{t("next")}</span>
            <ChevronRight className="rtl:rotate-180" aria-hidden />
          </Button>
        )}
      </div>
    </nav>
  );
}
