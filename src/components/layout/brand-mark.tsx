import { cn } from "@/lib/utils";

/** The app's mark: an ink tile with "En" and a vermilion marker dot. No stock icon. */
export function BrandMark({ className, onLight = false }: { className?: string; onLight?: boolean }) {
  return (
    <span
      aria-hidden
      dir="ltr"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-[10px] font-display text-sm font-semibold",
        "bg-primary text-primary-foreground",
        className,
      )}
    >
      En
      <span className={cn("absolute -top-0.5 -right-0.5 size-2 rounded-full bg-marker ring-2", onLight ? "ring-background" : "ring-sidebar")} />
    </span>
  );
}
