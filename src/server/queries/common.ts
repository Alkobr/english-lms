import "server-only";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function str(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.length > 0 ? s : undefined;
}

export function pageOf(v: string | string[] | undefined): number {
  const n = Number(str(v));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Removes characters that have meaning inside PostgREST filter strings. */
export function safeSearch(q: string | undefined): string | undefined {
  if (!q) return undefined;
  const cleaned = q.replace(/[%_,()\\*:."]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 60) : undefined;
}

export const PAGE_SIZE = 20;
