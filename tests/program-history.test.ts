import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { readProgramHistory } from "@/lib/program/server-history";
import { compactProgramHistory } from "@/lib/program/history";
import { generateProgram } from "@/lib/program/generate";
import type { Preferences } from "@/lib/program/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database.types";

const preferences: Preferences = { goal: "muscle_gain", age: 31, heightCm: 174, weightKg: 72, sex: "male", experience: "beginner", equipment: ["dumbbells"], trainingDays: [1, 3, 5], duration: 45, activity: "mixed", diet: "vegetarian", meals: 3, allergies: [], needsProfessionalGuidance: false, timeZone: "Asia/Kolkata" };
const base = generateProgram(preferences);
const older = { ...base, createdAt: "2026-09-01T00:00:00.000Z", startsOn: "2026-09-01" };
const newer = { ...base, createdAt: "2026-10-01T00:00:00.000Z", startsOn: "2026-10-01" };
const rows = [5, 4, 3, 2, 1].map(revision => ({ id: `plan-${revision}`, revision, snapshot: revision >= 3 ? newer : older, created_at: `2026-10-0${revision}T00:00:00.000Z` }));
function fixture(failSnapshots = false) {
  const calls: { projection: string; owner: string; ids?: string[]; before?: number }[] = [];
  const client = { from: () => {
    const call = { projection: "", owner: "" } as typeof calls[number]; calls.push(call);
    const query = {
      select: (value: string) => { call.projection = value; return query; },
      eq: (_field: string, value: string) => { call.owner = value; return query; },
      order: () => query, limit: () => query,
      lt: (_field: string, value: number) => { call.before = value; return query; },
      in: (_field: string, ids: string[]) => { call.ids = ids; return query; },
      abortSignal: async () => call.ids
        ? { error: failSnapshots ? { message: "Unavailable" } : null, data: rows.filter(row => call.ids!.includes(row.id)) }
        : { error: null, data: rows.filter(row => call.before === undefined || row.revision < call.before).slice(0, 2).map(row => ({ id: row.id, revision: row.revision, plan_created_at: row.snapshot.createdAt })) },
    }; return query;
  } } as unknown as SupabaseClient<Database>;
  return { client, calls };
}
describe("compact program history", () => {
  it("pages through server row caps but loads only the newest meal revision per plan", async () => {
    const { client, calls } = fixture(); const result = await readProgramHistory(client, "owner");
    expect(result.revision).toBe(5);
    expect(result.programs.map(p => p.id)).toEqual(["plan-5", "plan-2"]);
    expect(result.programs[1].program.startsOn).toBe("2026-09-01");
    expect(calls.every(c => c.owner === "owner")).toBe(true);
    expect(calls.filter(c => c.ids).map(c => c.ids)).toEqual([["plan-5", "plan-2"]]);
    expect(calls.filter(c => !c.ids)).toHaveLength(4);
  });
  it("does not return a partial history when snapshot loading fails", async () => {
    await expect(readProgramHistory(fixture(true).client, "owner")).rejects.toThrow("unavailable");
  });
  it("replaces meal revisions in client state while retaining previous training plans", () => {
    const records = rows.map(row => ({ id: row.id, createdAt: row.created_at, program: row.snapshot }));
    expect(compactProgramHistory(records).map(p => p.id)).toEqual(["plan-5", "plan-2"]);
  });
});
