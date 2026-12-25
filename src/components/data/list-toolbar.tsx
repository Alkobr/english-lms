"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, Search, X } from "lucide-react";
import { format } from "date-fns";
import { ar as arLocale, enGB } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Locale } from "@/i18n/config";
import { dateToIso, formatDate, ISO_DATE, isoToDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type FilterDef = {
  param: string;
  label: string;
  options: { value: string; label: string }[];
};

const ALL = "__all__";
/** Applied filters read as "on": a tinted control with the primary border. */
const ACTIVE = "border-primary/45 bg-accent text-accent-foreground";

/**
 * Search box, filter selects and an optional date range, all kept in the URL so lists are
 * shareable and server-rendered. Shows the result count when the page passes one.
 */
export function ListToolbar({
  searchLabel,
  filters = [],
  dateRange,
  resultCount,
}: {
  searchLabel?: string;
  filters?: FilterDef[];
  /** URL params for a from/to date range filter (YYYY-MM-DD). */
  dateRange?: { from: string; to: string; label?: string };
  resultCount?: number;
}) {
  const t = useTranslations("list");
  const rtl = useLocale() === "ar";
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const push = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    next.delete("page");
    const s = next.toString();
    startTransition(() => router.replace(s ? `${pathname}?${s}` : pathname));
  };

  // Debounced search.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q === current) return;
    const id = setTimeout(() => push((p) => (q.trim() ? p.set("q", q.trim()) : p.delete("q"))), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasDates = Boolean(dateRange && (params.get(dateRange.from) || params.get(dateRange.to)));
  const hasFilters = Boolean(params.get("q")) || filters.some((f) => params.get(f.param)) || hasDates;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center" aria-busy={pending}>
      <div className="relative sm:w-72">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          dir="auto"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={searchLabel ?? t("search")}
          aria-label={searchLabel ?? t("search")}
          // dir="auto" flips the input's own start side, so the icon gap follows the page instead.
          className={cn("bg-card", rtl ? "pr-8" : "pl-8")}
        />
      </div>
      {filters.map((f) => {
        const value = params.get(f.param);
        return (
          <Select
            key={f.param}
            value={value ?? ALL}
            onValueChange={(v) => push((p) => (v === ALL ? p.delete(f.param) : p.set(f.param, v)))}
          >
            <SelectTrigger className={cn("bg-card sm:w-44", value && ACTIVE)} aria-label={f.label}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>
                {f.label}: {t("all")}
              </SelectItem>
              {f.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
      {dateRange && (
        <DateRangeFilter
          label={dateRange.label ?? t("dateRange")}
          from={params.get(dateRange.from)}
          to={params.get(dateRange.to)}
          onChange={(from, to) =>
            push((p) => {
              if (from) p.set(dateRange.from, from);
              else p.delete(dateRange.from);
              if (to) p.set(dateRange.to, to);
              else p.delete(dateRange.to);
            })
          }
        />
      )}
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQ("");
            // Keep the active tab (?tab=...) when clearing filters.
            const tab = params.get("tab");
            startTransition(() => router.replace(tab ? `${pathname}?tab=${encodeURIComponent(tab)}` : pathname));
          }}
        >
          <X aria-hidden />
          {t("clear")}
        </Button>
      )}
      {resultCount !== undefined && (
        <p className="text-[13px] text-muted-foreground tabular-nums sm:ms-auto" aria-live="polite">
          {t("results", { count: resultCount })}
        </p>
      )}
    </div>
  );
}

function DateRangeFilter({
  label,
  from,
  to,
  onChange,
}: {
  label: string;
  from: string | null;
  to: string | null;
  onChange: (from: string | null, to: string | null) => void;
}) {
  const t = useTranslations("list");
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const validFrom = from && ISO_DATE.test(from) ? from : null;
  const validTo = to && ISO_DATE.test(to) ? to : null;
  const [draft, setDraft] = useState<DateRange | undefined>(undefined);
  const active = Boolean(validFrom || validTo);

  const text = active
    ? `${validFrom ? formatDate(validFrom, locale) : "…"} – ${validTo ? formatDate(validTo, locale) : "…"}`
    : `${label}: ${t("anyDate")}`;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setDraft({ from: validFrom ? isoToDate(validFrom) : undefined, to: validTo ? isoToDate(validTo) : undefined });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={label}
          className={cn("h-9 justify-start gap-2 bg-card px-3 font-normal tabular-nums sm:w-auto", !active && "text-muted-foreground", active && ACTIVE)}
        >
          <CalendarDays aria-hidden className="text-muted-foreground" />
          {text}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          dir={locale === "ar" ? "rtl" : "ltr"}
          locale={locale === "ar" ? arLocale : enGB}
          numerals="latn"
          formatters={locale === "ar" ? { formatWeekdayName: (d) => format(d, "EEEEE", { locale: arLocale }) } : undefined}
          selected={draft}
          defaultMonth={draft?.from}
          onSelect={(r) => {
            setDraft(r);
            if (r?.from && r?.to && r.from.getTime() !== r.to.getTime()) {
              onChange(dateToIso(r.from), dateToIso(r.to));
              setOpen(false);
            }
          }}
          autoFocus
        />
        <div className="flex items-center justify-between gap-2 border-t p-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!active && !draft?.from}
            onClick={() => {
              setDraft(undefined);
              onChange(null, null);
              setOpen(false);
            }}
          >
            {t("clearDates")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!draft?.from}
            onClick={() => {
              if (draft?.from) onChange(dateToIso(draft.from), dateToIso(draft.to ?? draft.from));
              setOpen(false);
            }}
          >
            {t("apply")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
