import { cn } from "@/lib/utils";

/** The frame every data table sits in: one border, one radius, sunken header (see ui/table). */
export function TableFrame({ children, className, footer }: { children: React.ReactNode; className?: string; footer?: React.ReactNode }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      {children}
      {footer && <div className="border-t px-4 py-3">{footer}</div>}
    </div>
  );
}
