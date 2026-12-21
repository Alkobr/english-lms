import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { GroupForm } from "@/features/groups/group-form";
import { groupCategoryOptions } from "@/features/groups/group-options";
import { requireStaff } from "@/server/auth/session";

export default async function NewGroupPage() {
  await requireStaff();
  const t = await getTranslations("groups");
  const categoryOptions = await groupCategoryOptions();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("new")} />
      <GroupForm
        group={{ id: null, code: "", name: "", category_id: null, cefr_level: null, objectives: null, status: "forming", created_on: null, notes: null }}
        categoryOptions={categoryOptions}
      />
    </div>
  );
}
