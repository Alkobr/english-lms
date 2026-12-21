"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PLAN_STATUSES } from "@/lib/enums";
import { setPlanStatus } from "./actions";

/** Changes a plan's status in place. Mohammed decides; nothing changes automatically. */
export function PlanStatusSelect({ planId, status }: { planId: string; status: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(v) =>
        startTransition(async () => {
          const r = await setPlanStatus(planId, v);
          if (r.ok) {
            toast.success(t("toast.saved"));
            router.refresh();
          } else {
            toast.error(t.has(`errors.${r.error}`) ? t(`errors.${r.error}`) : t("errors.generic"));
          }
        })
      }
    >
      <SelectTrigger className="w-40" aria-label={t("plans.fields.status")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PLAN_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {t(`enums.planStatus.${s}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
