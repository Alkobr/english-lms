import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { GroupForm } from "@/features/groups/group-form";
import { groupCategoryOptions } from "@/features/groups/group-options";
import { requireStaff } from "@/server/auth/session";
import { getGroup } from "@/server/queries/groups";

export default async function EditGroupPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const g = await getGroup(id);
  if (!g || !g.id || !g.status) notFound();
  const t = await getTranslations("groups");
  const categoryOptions = await groupCategoryOptions(g.category_id);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("edit")} description={g.name ?? undefined} />
      <GroupForm
        group={{
          id: g.id,
          code: g.code ?? "",
          name: g.name ?? "",
          category_id: g.category_id,
          cefr_level: g.cefr_level,
          objectives: g.objectives,
          status: g.status,
          created_on: g.created_on,
          notes: g.notes,
        }}
        categoryOptions={categoryOptions}
      />
    </div>
  );
}
