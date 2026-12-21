import { getTranslations } from "next-intl/server";
import { Construction } from "lucide-react";

/** Honest placeholder for a section that is built in a later phase. No fake controls. */
export async function PlannedSection({ phase, icon: Icon = Construction }: { phase: number; icon?: React.ComponentType<{ className?: string }> }) {
  const t = await getTranslations("empty");
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-card px-6 py-16 text-center">
      <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm text-muted-foreground">{t("comingIn", { phase })}</p>
    </div>
  );
}
