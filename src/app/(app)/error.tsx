"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown when a page fails to load. Nothing is lost; the user can retry or go home. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("errors");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="max-w-lg rounded-lg border bg-card p-6">
      <h1 className="text-[22px] leading-7 font-semibold">{t("pageTitle")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("pageBody")}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden />
          {t("retry")}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">{t("home")}</Link>
        </Button>
      </div>
    </div>
  );
}
