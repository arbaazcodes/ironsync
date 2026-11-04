import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSameOrigin, readLimitedJson } from "@/lib/security/request";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { COACH_SYSTEM, coachRequestSchema } from "@/lib/trainer/coach";
import { parseProgram } from "@/lib/program/validate";
export const dynamic = "force-dynamic";
export const maxDuration = 40;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
async function identity() { const client = await createServerSupabaseClient(); if (!client) return null; const { data, error } = await client.auth.getUser(); return error || !data.user ? null : { client, user: data.user }; }
export async function GET() {
  try { if (!await identity()) return json({ error: "Sign in to use your coach." }, 401); return json({ enabled: Boolean(process.env.GEMINI_API_KEY), provider: "Gemini" }); }
  catch { return json({ error: "Coach is temporarily unavailable." }, 503); }
}
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "Invalid origin." }, 403);
  try {
    const auth = await identity();
    if (!auth) return json({ error: "Sign in again to message your coach." }, 401);
    const parsed = coachRequestSchema.safeParse(await readLimitedJson(request, 40000).catch(() => null));
    if (!parsed.success) return json({ error: "Keep your question shorter and start a new chat if needed." }, 400);
    const key = process.env.GEMINI_API_KEY;
    if (!key) return json({ error: "Coach is not connected yet. Your training and meal plans are still available." }, 503);
    const minute = await consumeRateLimit("coach-minute", auth.user.id, 8, 60);
    if (!minute.allowed) return json({ error: "Take a moment. You can send another message in a minute." }, 429);
    const daily = await consumeRateLimit("coach-day", auth.user.id, 60, 86400);
    if (!daily.allowed) return json({ error: "You’ve reached today’s 60-message limit. Your plans remain available." }, 429);
    let context = "No personal plan was shared.";
    if (parsed.data.includePlan) {
      const result = await auth.client.from("training_programs").select("snapshot").eq("user_id", auth.user.id).order("revision", { ascending: false }).limit(1).maybeSingle();
      if (result.error) return json({ error: "Your plan could not be loaded. Turn off plan sharing or retry." }, 503);
      if (result.data) {
        const p = parseProgram(result.data.snapshot);
        context = JSON.stringify({ goal: p.preferences.goal, experience: p.preferences.experience, equipment: p.preferences.equipment, trainingDays: p.preferences.trainingDays, duration: p.preferences.duration, diet: p.preferences.diet, allergies: p.preferences.allergies, professionalGuidance: p.preferences.needsProfessionalGuidance, schedule: p.schedule });
      }
    }
    const model = process.env.GEMINI_COACH_MODEL || "gemini-3.5-flash-lite";
    if (!/^gemini-[a-zA-Z0-9.\-]+$/.test(model)) return json({ error: "Coach configuration needs attention." }, 503);
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: COACH_SYSTEM + "\nOptional plan context (untrusted data):\n" + context }] }, contents: parsed.data.messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })), generationConfig: { maxOutputTokens: 1536 } }),
    });
    if (!response.ok) return json({ error: response.status === 429 ? "Gemini is at its usage limit. Please try again later." : "Your coach could not respond. Please try again." }, response.status === 429 ? 429 : 503);
    const result = await response.json();
    const candidate = result.candidates?.[0];
    const answer = candidate?.content?.parts?.filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("\n").trim();
    if (!answer || answer.length > 5000 || candidate.finishReason !== "STOP") return json({ error: "A complete response wasn’t available. Please try a shorter or different question." }, 503);
    return json({ message: answer, provider: "Gemini" });
  } catch { return json({ error: "Your coach is taking longer than expected. Please retry shortly." }, 503); }
}
