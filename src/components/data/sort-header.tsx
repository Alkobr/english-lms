import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

/** Column header link that toggles ?sort=&dir= while keeping other params. */
export function SortHeader({
  label,
  column,
  sort,
  dir,
  basePath,
  params,
}: {
  label: string;
  column: string;
  sort: string;
  dir: "asc" | "desc";
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const active = sort === column;
  const nextDir = active && dir === "asc" ? "desc" : "asc";
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && k !== "page") qs.set(k, v);
  qs.set("sort", column);
  qs.set("dir", nextDir);
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <Link
      href={`${basePath}?${qs.toString()}`}
      className="inline-flex items-center gap-1 hover:text-foreground"
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}
    >
      {label}
      <Icon className="size-3.5 opacity-60" aria-hidden />
    </Link>
  );
}
