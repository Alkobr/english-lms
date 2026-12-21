"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FormActions } from "@/components/forms/form-actions";
import { FormSection, SelectField, TextareaField, TextField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { businessToday } from "@/lib/dates";
import { CEFR_LEVELS, GROUP_STATUSES, type CefrLevel } from "@/lib/enums";
import { enumOptions } from "@/lib/i18n-options";
import { saveGroup } from "./actions";
import { groupSchema } from "./schemas";

export type GroupValues = {
  id: string | null;
  code: string;
  name: string;
  category_id: string | null;
  cefr_level: CefrLevel | null;
  objectives: string | null;
  status: (typeof GROUP_STATUSES)[number];
  created_on: string | null;
  notes: string | null;
};

export function GroupForm({ group, categoryOptions }: { group: GroupValues; categoryOptions: Option[] }) {
  const t = useTranslations();
  const router = useRouter();
  const { form, onSubmit, pending, errorOf } = useActionForm({
    schema: groupSchema,
    defaultValues: {
      ...group,
      category_id: group.category_id ?? undefined,
      created_on: group.created_on ?? businessToday(),
      objectives: group.objectives ?? "",
      notes: group.notes ?? "",
    },
    action: saveGroup,
    successMessage: t("toast.saved"),
    onSuccess: (data) => {
      router.push(`/courses/groups/${(data as { id: string }).id}`);
      router.refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormSection title={group.id ? t("groups.edit") : t("groups.new")}>
        <TextField register={form.register} name="code" label={t("groups.fields.code")} description={t("groups.fields.codeHint")} required dir="ltr" error={errorOf("code")} />
        <TextField register={form.register} name="name" label={t("groups.fields.name")} required error={errorOf("name")} />
        <SelectField control={form.control} name="category_id" label={t("groups.fields.category")} required options={categoryOptions} error={errorOf("category_id")} />
        <SelectField
          control={form.control}
          name="cefr_level"
          label={t("groups.fields.cefrLevel")}
          options={CEFR_LEVELS.map((l) => ({ value: l, label: t(`enums.cefr.${l}`) }))}
          allowEmpty
          emptyLabel={t("common.notSet")}
        />
        <SelectField control={form.control} name="status" label={t("groups.fields.status")} required options={enumOptions(t, "groupStatus", GROUP_STATUSES)} />
        <TextField register={form.register} name="created_on" type="date" required label={t("groups.fields.createdOn")} error={errorOf("created_on")} />
        <TextareaField register={form.register} name="objectives" label={t("groups.fields.objectives")} className="sm:col-span-2" error={errorOf("objectives")} />
        <TextareaField register={form.register} name="notes" label={t("groups.fields.notes")} className="sm:col-span-2" error={errorOf("notes")} />
      </FormSection>
      <FormActions pending={pending} submitLabel={t("actions.save")} cancelHref={group.id ? `/courses/groups/${group.id}` : "/courses?tab=groups"} />
    </form>
  );
}
