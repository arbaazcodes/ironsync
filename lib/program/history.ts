import type { ProgramRecord } from "./types";

/** Meal edits retain the plan's original timestamp. Keep its newest revision. */
export function compactProgramHistory(records: ProgramRecord[]) {
  const seen = new Set<string>();
  return records.filter(record => {
    const key = record.program.createdAt;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
