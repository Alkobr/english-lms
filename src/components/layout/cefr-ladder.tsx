import { CEFR_LEVELS } from "@/lib/enums";

const fill = ["bg-cefr-a1", "bg-cefr-a2", "bg-cefr-b1", "bg-cefr-b2", "bg-cefr-c1", "bg-cefr-c2"];

/** Six rising steps, A1 to C2: the journey every student in the app is on. Decorative. */
export function CefrLadder() {
  return (
    <div aria-hidden dir="ltr" className="flex h-64 items-end gap-2 sm:gap-3">
      {CEFR_LEVELS.map((level, i) => (
        <div key={level} className="flex flex-1 flex-col items-start gap-2">
          <span className="font-display text-sm font-medium text-white/70">{level}</span>
          <div className={`w-full rounded-t-md ${fill[i]} ${i === 5 ? "ring-1 ring-white/25" : ""}`} style={{ height: `${(i + 1) * 15}%`, minHeight: 24 + i * 34 }} />
        </div>
      ))}
    </div>
  );
}
