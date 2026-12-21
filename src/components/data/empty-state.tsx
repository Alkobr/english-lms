/** A quiet, start-aligned empty state: what is missing, why, and the one thing to do next. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Kept for call-site compatibility; empty states no longer show a decorative icon. */
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-lg border border-dashed border-input bg-card/60 px-5 py-8 sm:px-8">
      <p className="font-display text-xl font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
