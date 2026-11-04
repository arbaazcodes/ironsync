import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSameOrigin, readLimitedJson } from "@/lib/security/request";
import { mealEditSchema, type MealEdit } from "@/lib/program/types";
import { parseProgram } from "@/lib/program/validate";
import { applyMealEdit } from "@/lib/program/meal-planner";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import type { Json } from "@/lib/types/database.types";
export const dynamic = "force-dynamic";
const schema = z.object({ edit: mealEditSchema, expectedRevision: z.number().int().min(1).max(1000000) }).strict();
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const canonicalEdits = (edits: MealEdit[] = []) => JSON.stringify([...edits].sort((a, b) => a.date.localeCompare(b.date) || a.mealIndex - b.mealIndex || a.ingredientIndex - b.ingredientIndex));
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "Invalid origin." }, 403);
  try {
    const client = await createServerSupabaseClient();
    const identity = client && await client.auth.getUser();
    if (!client || identity?.error || !identity?.data.user) return json({ error: "Sign in before editing your meals." }, 401);
    const parsed = schema.safeParse(await readLimitedJson(request, 8000).catch(() => null));
    if (!parsed.success) return json({ error: "Check the food and portion before saving." }, 400);
    const user = identity.data.user;
    const quota = await consumeRateLimit("meal-save", user.id, 20, 60);
    if (!quota.allowed) return json({ error: "Please wait a minute before saving another meal change." }, 429);
    const latest = await client.from("training_programs").select("id,revision,snapshot,created_at").eq("user_id", user.id).order("revision", { ascending: false }).limit(1).maybeSingle();
    if (latest.error) return json({ error: "Cloud saving is unavailable. Try again." }, 503);
    if (!latest.data || latest.data.revision !== parsed.data.expectedRevision) return json({ error: "Your plan changed. Reload it before editing this meal." }, 409);
    let program, original;
    try { original = parseProgram(latest.data.snapshot); program = applyMealEdit(original, parsed.data.edit); }
    catch { return json({ error: "This alternative or meal is not available for your preferences." }, 400); }
    if (canonicalEdits(program.nutrition.edits) === canonicalEdits(original.nutrition.edits))
      return json({ record: { id: latest.data.id, program: original, createdAt: latest.data.created_at }, revision: latest.data.revision });
    const id = crypto.randomUUID(), createdAt = new Date().toISOString(), revision = latest.data.revision + 1;
    const saved = await client.from("training_programs").insert({ id, user_id: user.id, revision, snapshot: program as unknown as Json, created_at: createdAt });
    if (saved.error) return json({ error: saved.error.code === "23505" ? "Your plan changed. Reload and try again." : "This change was not saved. Please retry." }, saved.error.code === "23505" ? 409 : 503);
    return json({ record: { id, program, createdAt }, revision });
  } catch { return json({ error: "This change was not saved. Please retry." }, 503); }
}
