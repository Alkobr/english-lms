import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";

export type PlannedModule = "sessions" | "subscriptions" | "payments" | "reports";

/**
 * Honest placeholder for a module built in a later phase: when it arrives and what it will do,
 * in plain words. No fake controls, no sample numbers.
 */
export async function PlannedSection({ phase, module }: { phase: number | string; module?: PlannedModule }) {
  const t = await getTranslations("planned");
  const items = module ? Object.values(t.raw(`${module}.items`) as Record<string, string>) : [];
  return (
    <section className="max-w-2xl rounded-lg border border-dashed border-input bg-card px-6 py-6 sm:px-8">
      <p className="text-[13px] font-medium text-primary">{t("phase", { phase })}</p>
      {module && <h2 className="mt-1 text-[22px] leading-7 font-semibold">{t(`${module}.title`)}</h2>}
      {items.length > 0 && (
        <ul className="mt-4 space-y-2.5 text-sm">
          {items.map((item) => (
            <li key={item} className="flex gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 text-[13px] text-muted-foreground">{t("noData")}</p>
    </section>
  );
}
