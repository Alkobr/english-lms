"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function FormActions({ pending, submitLabel, cancelHref }: { pending: boolean; submitLabel: string; cancelHref: string }) {
  const t = useTranslations("actions");
  return (
    <div className="flex items-center justify-end gap-2">
      <Button variant="outline" asChild>
        <Link href={cancelHref}>{t("cancel")}</Link>
      </Button>
      <Button type="submit" disabled={pending}>
        {pending ? t("saving") : submitLabel}
      </Button>
    </div>
  );
}
