import { CEFR_LEVELS } from "@/lib/enums";
import { cn } from "@/lib/utils";

const fill = ["bg-cefr-a1", "bg-cefr-a2", "bg-cefr-b1", "bg-cefr-b2", "bg-cefr-c1", "bg-cefr-c2"];
const ink = ["text-foreground", "text-foreground", "text-foreground", "text-white", "text-white", "text-white"];

/**
 * The CEFR ladder as a six-step track: levels reached are filled, the steps still to climb
 * up to the target are outlined, the rest stay quiet. Always reads A1 to C2, left to right.
 */
export function LevelTrack({
  current,
  target,
  label,
  className,
}: {
  current: string | null | undefined;
  target?: string | null;
  label: string;
  className?: string;
}) {
  const ci = current ? CEFR_LEVELS.indexOf(current as (typeof CEFR_LEVELS)[number]) : -1;
  const ti = target ? CEFR_LEVELS.indexOf(target as (typeof CEFR_LEVELS)[number]) : -1;
  return (
    <ol dir="ltr" aria-label={label} className={cn("grid grid-cols-6 gap-1", className)}>
      {CEFR_LEVELS.map((level, i) => {
        const reached = ci >= 0 && i <= ci;
        const ahead = ti > ci && i > ci && i <= ti;
        return (
          <li
            key={level}
            aria-current={i === ci ? "step" : undefined}
            className={cn(
              "flex h-9 items-center justify-center rounded-sm text-[13px] font-semibold tabular-nums",
              reached && [fill[i], ink[i]],
              ahead && "border border-dashed border-primary/60 bg-card text-primary",
              !reached && !ahead && "bg-muted text-muted-foreground/70",
              i === ci && "shadow-[inset_0_0_0_2px_var(--foreground)]",
            )}
          >
            {level}
          </li>
        );
      })}
    </ol>
  );
}
