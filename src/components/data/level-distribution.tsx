import { getTranslations } from "next-intl/server";
import { CEFR_LEVELS } from "@/lib/enums";
import { cn } from "@/lib/utils";

const fill: Record<string, string> = {
  A1: "bg-cefr-a1",
  A2: "bg-cefr-a2",
  B1: "bg-cefr-b1",
  B2: "bg-cefr-b2",
  C1: "bg-cefr-c1",
  C2: "bg-cefr-c2",
};

/** Students across the CEFR ladder. One bar, segments sized by real counts, plus a labelled row per level. */
export async function LevelDistribution({ counts, unassessed }: { counts: Record<string, number>; unassessed: number }) {
  const t = await getTranslations("levels");
  const assessed = CEFR_LEVELS.reduce((sum, l) => sum + (counts[l] ?? 0), 0);
  return (
    <div className="space-y-4">
      <div dir="ltr" className="flex h-3 overflow-hidden rounded-sm bg-muted" role="img" aria-label={t("barLabel", { n: assessed })}>
        {assessed > 0 &&
          CEFR_LEVELS.map((l) =>
            counts[l] ? <div key={l} className={fill[l]} style={{ width: `${((counts[l] ?? 0) / assessed) * 100}%` }} /> : null,
          )}
      </div>
      <ul dir="ltr" className="grid grid-cols-3 gap-x-4 gap-y-2 text-sm sm:grid-cols-6">
        {CEFR_LEVELS.map((l) => (
          <li key={l} className="flex items-center gap-2">
            <span aria-hidden className={cn("size-2.5 shrink-0 rounded-[2px]", fill[l])} />
            <span dir="ltr" className="font-medium">{l}</span>
            <span className="tabular-nums text-muted-foreground">{counts[l] ?? 0}</span>
          </li>
        ))}
      </ul>
      {unassessed > 0 && <p className="text-[13px] text-muted-foreground">{t("unassessed", { n: unassessed })}</p>}
    </div>
  );
}
