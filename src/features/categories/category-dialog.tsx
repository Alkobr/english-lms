"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { saveCategory } from "./actions";
import { categorySchema } from "./schemas";

type Category = { id: string; code: string; name_en: string; name_ar: string; sort_order: number };

export function CategoryDialog({ category, trigger }: { category?: Category; trigger: React.ReactNode }) {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: categorySchema,
    defaultValues: {
      id: category?.id ?? null,
      code: category?.code ?? "",
      name_en: category?.name_en ?? "",
      name_ar: category?.name_ar ?? "",
      sort_order: category?.sort_order ?? 100,
    },
    action: saveCategory,
    successMessage: t("toast.saved"),
    onSuccess: () => {
      setOpen(false);
      if (!category) form.reset();
      router.refresh();
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{category ? t("categories.edit") : t("categories.add")}</DialogTitle>
            <DialogDescription className="sr-only">{t("categories.title")}</DialogDescription>
          </DialogHeader>
          <TextField register={form.register} name="name_ar" label={t("categories.fields.nameAr")} required error={errorOf("name_ar")} dir="rtl" />
          <TextField register={form.register} name="name_en" label={t("categories.fields.nameEn")} required error={errorOf("name_en")} dir="ltr" />
          {!category && (
            <TextField
              register={form.register}
              name="code"
              label={t("categories.fields.code")}
              description={t("categories.fields.codeHint")}
              required
              error={errorOf("code")}
              dir="ltr"
            />
          )}
          <TextField register={form.register} name="sort_order" type="number" inputMode="numeric" label={t("categories.fields.sortOrder")} error={errorOf("sort_order")} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? t("actions.saving") : t("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
