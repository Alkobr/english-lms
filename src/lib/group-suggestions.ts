import { levelMatch, type CefrLevel } from "./enums";

export type SuggestionCandidate = {
  enrollment_id: string;
  student_level: CefrLevel | null;
  status: string;
  student_name: string;
};

const ORDER = { same: 0, adjacent: 1, unknown: 2, far: 3 } as const;

/**
 * FR-CG-5: compatible students (same or adjacent CEFR level) come first. Students without an
 * assessed level, then students at a different level, follow with a clear label, so Mohammed can
 * still pick them (W5 "add from search"). Suggestions only: nothing is placed automatically.
 */
export function rankSuggestions<T extends SuggestionCandidate>(groupLevel: CefrLevel | null, candidates: T[]) {
  return candidates
    .map((c) => ({ ...c, match: levelMatch(groupLevel, c.student_level) }))
    .sort(
      (a, b) =>
        ORDER[a.match] - ORDER[b.match] ||
        Number(b.status === "active") - Number(a.status === "active") ||
        a.student_name.localeCompare(b.student_name),
    );
}
