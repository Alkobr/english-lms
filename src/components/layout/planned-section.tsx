import { getTranslations } from "next-intl/server";

/** Honest placeholder for a section that is built in a later phase. No fake controls. */
export async function PlannedSection({ phase }: { phase: number; icon?: React.ComponentType<{ className?: string }> }) {
  const t = await getTranslations("empty");
  return (
    <div className="rounded-lg border border-dashed border-input bg-card/60 px-5 py-8 sm:px-8">
      <p className="text-sm text-muted-foreground">{t("comingIn", { phase })}</p>
    </div>
  );
}
