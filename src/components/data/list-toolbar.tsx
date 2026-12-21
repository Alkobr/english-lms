"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type FilterDef = {
  param: string;
  label: string;
  options: { value: string; label: string }[];
};

const ALL = "__all__";

/** Search box + filter selects that live in the URL, so lists are shareable and server-rendered. */
export function ListToolbar({ searchLabel, filters = [] }: { searchLabel?: string; filters?: FilterDef[] }) {
  const t = useTranslations("list");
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

  const hasFilters = Boolean(params.get("q")) || filters.some((f) => params.get(f.param));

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
          className="ps-8"
        />
      </div>
      {filters.map((f) => (
        <Select
          key={f.param}
          value={params.get(f.param) ?? ALL}
          onValueChange={(v) => push((p) => (v === ALL ? p.delete(f.param) : p.set(f.param, v)))}
        >
          <SelectTrigger className="sm:w-44" aria-label={f.label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{f.label}: {t("all")}</SelectItem>
            {f.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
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
    </div>
  );
}
