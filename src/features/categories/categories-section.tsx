"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/data/confirm-button";
import { StatusBadge } from "@/components/data/status-badge";
import { localizedName } from "@/lib/i18n-options";
import { deleteCategory, setCategoryActive } from "./actions";
import { CategoryDialog } from "./category-dialog";

export type CategoryRow = {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  sort_order: number;
  is_active: boolean;
  usage: number;
};

export function CategoriesSection({ categories }: { categories: CategoryRow[] }) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <section className="rounded-lg border bg-card p-5" aria-labelledby="categories-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="categories-heading" className="panel-title text-[15px] leading-[22px] font-semibold">{t("categories.title")}</h2>
        <CategoryDialog
          trigger={
            <Button size="sm">
              <Plus aria-hidden />
              {t("categories.add")}
            </Button>
          }
        />
      </div>
      <ul className="mt-3 divide-y">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium" dir="auto">{localizedName(c, locale)}</p>
              <p className="text-xs text-muted-foreground">
                {c.usage > 0 ? t("categories.used", { n: c.usage }) : t("categories.unused")}
              </p>
            </div>
            {!c.is_active && <StatusBadge tone="neutral">{t("settings.inactive")}</StatusBadge>}
            <div className="flex items-center gap-1">
              <CategoryDialog
                category={c}
                trigger={
                  <Button variant="ghost" size="sm" aria-label={`${t("actions.edit")}: ${localizedName(c, locale)}`}>
                    <Pencil aria-hidden />
                    <span className="sr-only sm:not-sr-only">{t("actions.edit")}</span>
                  </Button>
                }
              />
              {c.usage === 0 ? (
                <ConfirmButton
                  variant="ghost"
                  label={t("actions.delete")}
                  title={t("categories.deleteTitle")}
                  description={t("categories.deleteBody")}
                  confirmLabel={t("actions.delete")}
                  action={() => deleteCategory(c.id)}
                  successMessage={t("toast.deleted")}
                />
              ) : c.is_active ? (
                <ConfirmButton
                  variant="ghost"
                  label={t("categories.deactivate")}
                  title={t("categories.archiveTitle")}
                  description={t("categories.archiveBody")}
                  confirmLabel={t("categories.deactivate")}
                  action={() => setCategoryActive(c.id, false)}
                  successMessage={t("toast.saved")}
                />
              ) : (
                <ActivateButton id={c.id} label={t("categories.activate")} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ActivateButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setCategoryActive(id, true);
          if (result.ok) router.refresh();
        })
      }
    >
      {label}
    </Button>
  );
}
