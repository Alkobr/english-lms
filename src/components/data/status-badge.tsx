import { cn } from "@/lib/utils";

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

/** Dot colour + text colour per tone. Badges are a dot and a word, not filled pills. */
const toneClass: Record<Tone, { dot: string; text: string }> = {
  neutral: { dot: "bg-muted-foreground/50", text: "text-muted-foreground" },
  success: { dot: "bg-success", text: "text-success" },
  warning: { dot: "bg-warning", text: "text-warning" },
  danger: { dot: "bg-danger", text: "text-danger" },
  info: { dot: "bg-info", text: "text-info" },
  brand: { dot: "bg-primary", text: "text-accent-foreground" },
};

/** Tones are meaningful: green = good/active, amber = needs attention, red = problem, grey = inactive. */
export const statusTone: Record<string, Tone> = {
  // students
  prospect: "info",
  assessed: "brand",
  active: "success",
  inactive: "neutral",
  archived: "neutral",
  // plans
  draft: "neutral",
  completed: "info",
  superseded: "neutral",
  cancelled: "neutral",
  // enrollments
  pending: "warning",
  paused: "warning",
  withdrawn: "neutral",
  // groups
  forming: "warning",
  closed: "neutral",
};

export function StatusBadge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  const c = toneClass[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap", c.text, className)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", c.dot)} />
      {children}
    </span>
  );
}

const levelClass: Record<string, string> = {
  A1: "bg-cefr-a1 text-accent-foreground",
  A2: "bg-cefr-a2 text-accent-foreground",
  B1: "bg-cefr-b1 text-[oklch(0.25_0.12_268)]",
  B2: "bg-cefr-b2 text-white",
  C1: "bg-cefr-c1 text-white",
  C2: "bg-cefr-c2 text-white",
};

/** CEFR level on the A1 to C2 ladder: the deeper the colour, the higher the level. */
export function LevelBadge({ level }: { level: string | null | undefined }) {
  if (!level) return <span className="text-muted-foreground">—</span>;
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex h-5 min-w-8 items-center justify-center rounded-[4px] px-1.5 text-[11px] font-semibold tabular-nums",
        levelClass[level] ?? "bg-muted text-foreground",
      )}
    >
      {level}
    </span>
  );
}
