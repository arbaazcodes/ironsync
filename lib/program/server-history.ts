import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database.types";
import { parseProgram } from "./validate";
import type { ProgramRecord } from "./types";

/** Fetch small revision metadata before loading one snapshot per training plan.
 * Keyset pagination also prevents the Data API's row cap from dropping old plans.
 */
export async function readProgramHistory(client: SupabaseClient<Database>, owner: string) {
  const selected: string[] = [];
  const seen = new Set<string>();
  const signal = AbortSignal.timeout(10000);
  let before: number | undefined;
  let revision = 0;
  while (true) {
    let query = client.from("training_programs")
      .select("id,revision,plan_created_at:snapshot->>createdAt")
      .eq("user_id", owner).order("revision", { ascending: false }).limit(500);
    if (before !== undefined) query = query.lt("revision", before);
    const result = await query.abortSignal(signal);
    if (result.error) throw new Error("Program history is unavailable");
    if (!result.data?.length) break;
    if (!revision) revision = result.data[0].revision;
    for (const row of result.data) {
      const key = typeof row.plan_created_at === "string" ? row.plan_created_at : row.id;
      if (!seen.has(key)) { seen.add(key); selected.push(row.id); }
    }
    const next = result.data[result.data.length - 1].revision;
    if (before !== undefined && next >= before) throw new Error("Program history did not advance");
    before = next;
  }
  const records = new Map<string, ProgramRecord>();
  for (let offset = 0; offset < selected.length; offset += 50) {
    const result = await client.from("training_programs").select("id,snapshot,created_at")
      .eq("user_id", owner).in("id", selected.slice(offset, offset + 50)).abortSignal(signal);
    if (result.error) throw new Error("Program snapshots are unavailable");
    for (const row of result.data || []) records.set(row.id, {
      id: row.id, program: parseProgram(row.snapshot), createdAt: row.created_at,
    });
  }
  if (records.size !== selected.length) throw new Error("Program history is incomplete");
  return { programs: selected.map(id => records.get(id)!), revision };
}
