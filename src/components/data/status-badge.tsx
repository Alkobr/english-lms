import { cn } from "@/lib/utils";

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  success: "bg-success-soft text-success border-success/20",
  warning: "bg-warning-soft text-[oklch(0.5_0.12_70)] border-warning/25",
  danger: "bg-danger-soft text-danger border-danger/20",
  info: "bg-info-soft text-info border-info/20",
  brand: "bg-accent text-accent-foreground border-primary/15",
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
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function LevelBadge({ level }: { level: string | null | undefined }) {
  if (!level) return <span className="text-muted-foreground">—</span>;
  return (
    <span
      dir="ltr"
      className="inline-flex min-w-9 justify-center rounded-md border border-primary/20 bg-accent px-1.5 py-0.5 font-mono text-xs font-semibold text-accent-foreground"
    >
      {level}
    </span>
  );
}
