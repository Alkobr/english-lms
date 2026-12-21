import Link from "next/link";
import { cn } from "@/lib/utils";

/** A grid of figures sharing one frame; columns collapse on small screens. */
export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-3 xl:grid-cols-6", className)}>
      {children}
    </dl>
  );
}

/**
 * One real figure: a label, the number, and optional context in words.
 * Never shows invented trends; context must come from the same data.
 */
export function StatCard({
  label,
  value,
  context,
  href,
  tone = "default",
}: {
  label: string;
  value: string | number;
  context?: string;
  href?: string;
  tone?: "default" | "attention";
}) {
  const body = (
    <>
      <dt className="text-[13px] leading-5 text-muted-foreground">{label}</dt>
      <dd className={cn("mt-2 font-display text-[40px] leading-10 font-semibold tabular-nums", tone === "attention" && value !== 0 && "text-warning")}>
        {value}
      </dd>
      {context && <dd className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{context}</dd>}
    </>
  );
  const base = "block bg-card p-5 min-w-0";
  return href ? (
    <Link href={href} className={cn(base, "transition-colors duration-150 hover:bg-accent/50 focus-visible:relative focus-visible:z-10")}>
      {body}
    </Link>
  ) : (
    <div className={base}>{body}</div>
  );
}
