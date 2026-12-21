import { cn } from "@/lib/utils";

/** A page section: a Markazi heading, an optional description and actions, then content. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={headingId} className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1">
          <h2 id={headingId} className="text-[22px] leading-7 font-semibold">
            {title}
          </h2>
          {description && <p className="max-w-prose text-[13px] leading-5 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** The one white working surface. Padding is the design-system default (20px). */
export function Panel({ children, className, flush = false }: { children: React.ReactNode; className?: string; flush?: boolean }) {
  return <div className={cn("rounded-lg border bg-card", !flush && "p-5", className)}>{children}</div>;
}

/** Title row inside a panel. */
export function PanelHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
      <div className="min-w-0">
        <h3 className="text-[15px] leading-[22px] font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
