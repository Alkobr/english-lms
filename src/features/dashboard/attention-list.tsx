import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { LevelBadge } from "@/components/data/status-badge";

export type AttentionRow = { key: string; href: string; name: string; level?: string | null; meta?: string; actionHref: string; actionLabel: string };

/** One group of things to do: a plain sentence, the count, the first few rows with their next step. */
export function AttentionGroup({
  title,
  hint,
  total,
  rows,
  viewAllHref,
  viewAllLabel,
  rtl,
}: {
  title: string;
  hint: string;
  total: number;
  rows: AttentionRow[];
  viewAllHref: string;
  viewAllLabel: string;
  rtl: boolean;
}) {
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
    <section className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="flex items-baseline gap-2 text-base font-semibold">
          <span className="font-display text-2xl leading-none tabular-nums text-primary">{total}</span>
          {title}
        </h3>
        {total > rows.length && (
          <Link href={viewAllHref} className="shrink-0 text-sm text-primary hover:underline">
            {viewAllLabel}
          </Link>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      <ul className="mt-3 divide-y rounded-md border">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-3 px-3 py-2.5 text-sm">
            <Link href={r.href} className="min-w-0 truncate font-medium hover:underline" dir="auto">
              {r.name}
            </Link>
            {r.level !== undefined && <LevelBadge level={r.level} />}
            {r.meta && <span className="hidden truncate text-muted-foreground sm:inline">{r.meta}</span>}
            <Link
              href={r.actionHref}
              className="ms-auto inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-accent"
            >
              {r.actionLabel}
              <Arrow className="size-3.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
