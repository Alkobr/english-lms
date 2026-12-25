"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatSessionTime } from "@/lib/dates";
import { formatClock } from "@/lib/schedule";
import type { ConflictSummary } from "./actions";

/** Overlap warning (D7): nothing is saved until Mohammed looks and chooses "Save anyway". */
export function ConflictNotice({
  conflicts,
  locale,
  onSaveAnyway,
  pending,
}: {
  conflicts: ConflictSummary[];
  locale: Locale;
  onSaveAnyway: () => void;
  pending: boolean;
}) {
  const t = useTranslations("sessions.conflict");
  return (
    <div role="alert" className="rounded-lg border border-warning/50 bg-warning-soft p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <TriangleAlert className="size-4 text-warning" aria-hidden />
        {t("title", { count: conflicts.length })}
      </p>
      <ul className="mt-2 space-y-1">
        {conflicts.map((c) => {
          const when = formatSessionTime(c.starts_at, locale);
          return (
            <li key={c.id}>
              {c.busy ? (
                <span>
                  <span className="tabular-nums">
                    {when.day} · <span dir="ltr">{formatClock(c.starts_at, locale)}–{formatClock(c.ends_at, locale)}</span>
                  </span>{" "}
                  · {t("busyInGoogle")}
                </span>
              ) : (
                <Link href={`/sessions/${c.id}`} target="_blank" className="hover:underline">
                  <span className="tabular-nums">
                    {when.day} · <span dir="ltr">{formatClock(c.starts_at, locale)}–{formatClock(c.ends_at, locale)}</span>
                  </span>{" "}
                  · <bdi>{c.label}</bdi>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-muted-foreground">{t("body")}</p>
      <Button type="button" size="sm" variant="outline" className="mt-3" onClick={onSaveAnyway} disabled={pending}>
        {t("saveAnyway")}
      </Button>
    </div>
  );
}
