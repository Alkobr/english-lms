import { cn } from "@/lib/utils";

/**
 * An empty state is an invitation to act: what is missing, why it matters, and the next step.
 * The icon is small and functional (it names the kind of record), never a decorative bubble.
 */
export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
  className,
  compact = false,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("rounded-lg border border-dashed border-input bg-card", compact ? "px-5 py-6" : "px-6 py-10 sm:px-10", className)}>
      <div className="flex max-w-lg gap-4">
        {Icon && <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />}
        <div className="min-w-0">
          <p className="text-[15px] leading-[22px] font-semibold text-foreground">{title}</p>
          {description && <p className="mt-1 text-sm leading-[22px] text-muted-foreground">{description}</p>}
          {action && <div className="mt-4 flex flex-wrap gap-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}
