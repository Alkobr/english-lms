"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search, UserRound, UsersRound } from "lucide-react";
import { navGroups } from "@/components/layout/nav-items";
import { LevelBadge } from "@/components/data/status-badge";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { quickSearch, type SearchHit } from "./actions";

/** Ctrl+K / Cmd+K: jump to any student, group or page. */
export function QuickSearch() {
  const t = useTranslations();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const id = setTimeout(() => {
      startTransition(async () => {
        const r = await quickSearch(term);
        setHits(r.ok ? (r.data ?? []) : []);
      });
    }, 200);
    return () => clearTimeout(id);
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    setHits([]);
    router.push(href);
  };

  const term = q.trim().toLowerCase();
  const pages = navGroups
    .flatMap((g) => g.items)
    .map((i) => ({ ...i, label: t(`nav.${i.key}`) }))
    .filter((i) => !term || i.label.toLowerCase().includes(term));
  const students = term ? hits.filter((h) => h.kind === "student") : [];
  const groups = term ? hits.filter((h) => h.kind === "group") : [];

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-9 w-9 justify-start gap-2 overflow-hidden px-0 text-muted-foreground sm:w-48 sm:px-3"
        aria-label={t("search.open")}
      >
        <Search aria-hidden className="mx-auto sm:mx-0" />
        <span className="hidden flex-1 text-start sm:inline">{t("search.button")}</span>
        <kbd dir="ltr" className="ms-auto hidden rounded border bg-muted px-1.5 font-sans text-[11px] text-muted-foreground sm:inline">
          Ctrl K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t("search.open")}
        description={t("search.placeholder")}
        showCloseButton={false}
      >
        <CommandInput value={q} onValueChange={setQ} placeholder={t("search.placeholder")} dir="auto" />
        <CommandList>
          <CommandEmpty>{pending ? t("common.loading") : t("search.empty")}</CommandEmpty>
          {students.length > 0 && (
            <CommandGroup heading={t("nav.students")}>
              {students.map((s) => (
                <CommandItem key={s.id} value={`student-${s.id}`} onSelect={() => go(`/students/${s.id}`)}>
                  <UserRound aria-hidden />
                  <span dir="auto" className="truncate">{s.title}</span>
                  <LevelBadge level={s.level} />
                  {s.subtitle && <span dir="ltr" className="ms-auto text-xs text-muted-foreground tabular-nums">{s.subtitle}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {groups.length > 0 && (
            <CommandGroup heading={t("groups.title")}>
              {groups.map((g) => (
                <CommandItem key={g.id} value={`group-${g.id}`} onSelect={() => go(`/courses/groups/${g.id}`)}>
                  <UsersRound aria-hidden />
                  <span dir="auto" className="truncate">{g.title}</span>
                  <LevelBadge level={g.level} />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {pages.length > 0 && (
            <CommandGroup heading={t("search.pages")}>
              {pages.map((p) => (
                <CommandItem key={p.key} value={`page-${p.key}`} onSelect={() => go(p.href)}>
                  <p.icon aria-hidden />
                  {p.label}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
