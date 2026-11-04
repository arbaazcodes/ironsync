"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, MessageCircle, Sparkles, RotateCcw, Dumbbell, Utensils, Heart } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/context/AuthContext";
import { coachMessageSchema, coachContext, restoreCoachChat, type CoachMessage } from "@/lib/trainer/coach";
import { PageHeading } from "@/components/consumer/ui";
const prompts = [
  { text: "Help me with squat form", icon: Dumbbell },
  { text: "Suggest a budget-friendly protein meal", icon: Utensils },
  { text: "How should I plan my rest days?", icon: Heart },
];
export function CoachChat() { const { user } = useAuth(); return user ? <AccountChat key={user.id} owner={user.id} /> : null; }
function AccountChat({ owner }: { owner: string }) {
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [includePlan, setIncludePlan] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const storageKey = `ironsync:coach:v2:${owner}`;
  useEffect(() => {
    try { const restored = restoreCoachChat(JSON.parse(sessionStorage.getItem(storageKey) || sessionStorage.getItem(`ironsync:coach:v1:${owner}`) || "[]")); setMessages(restored.messages); setDraft(restored.draft); } catch {}
    setReady(true);
    return () => { const request = abort.current; abort.current = null; request?.abort(); };
  }, [storageKey, owner]);
  useEffect(() => {
    if (!ready) return;
    const pending = messages.at(-1)?.role === "user" ? messages.at(-1)!.text : "";
    const completed = pending ? messages.slice(0, -1) : messages;
    try { sessionStorage.setItem(storageKey, JSON.stringify({ messages: completed.slice(-40), draft: pending || draft })); } catch {}
  }, [messages, draft, ready, storageKey]);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: "nearest", behavior: "instant" }); }, [messages.length, busy]);
  async function send(text: string) {
    if (busy || abort.current || !ready || !text.trim()) return;
    const question = text.trim().slice(0, 1800);
    const previous = messages;
    const updated = [...previous, { role: "user" as const, text: question }];
    setMessages(updated); setDraft(""); setError(""); setBusy(true);
    const controller = new AbortController(); abort.current = controller;
    const timeout = setTimeout(() => controller.abort(), 38000);
    try {
      const response = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, body: JSON.stringify(coachContext(updated, includePlan)) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your message could not be sent.");
      const answer = coachMessageSchema.safeParse({ role: "assistant", text: result.message });
      if (!answer.success) throw new Error("Your coach returned an incomplete reply. Please retry.");
      if (!controller.signal.aborted && abort.current === controller) setMessages([...updated, answer.data].slice(-40));
    } catch (e) { if (abort.current === controller) { setMessages(previous); setDraft(question); setError(e instanceof Error && e.name !== "AbortError" ? e.message : "The request timed out. Your question is ready to retry."); } }
    finally { clearTimeout(timeout); if (abort.current === controller) { setBusy(false); abort.current = null; } }
  }
  return <div className="mx-auto max-w-2xl">
    <PageHeading eyebrow="Powered by Gemini" title="Your corner. Your coach." action={<button disabled={busy} onClick={() => { setMessages([]); setError(""); setDraft(""); }} aria-label="Start a new coach chat" className="flex min-h-11 items-center gap-2 text-xs font-bold"><RotateCcw size={16} /> New chat</button>} />
    <div className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-surface p-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-white"><MessageCircle size={23} /></span><div><h2 className="text-sm font-bold">IronSync Coach</h2><p className="mt-1 text-xs text-primary-muted">Training questions, whenever you need a hand.</p></div><Sparkles className="ml-auto shrink-0 text-accent" size={20} /></div>
    {!messages.length && <div className="py-5"><p className="text-2xl font-bold leading-tight">What are we working on?</p><p className="mt-2 text-sm text-primary-muted">Ask in English, Hindi or Hinglish.</p><div className="mt-5 space-y-2">{prompts.map(({ text, icon: Icon }) => <button key={text} disabled={!ready || busy} onClick={() => void send(text)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left text-sm font-semibold hover:border-accent"><Icon size={19} className="shrink-0 text-accent" />{text}</button>)}</div></div>}
    <div role="log" aria-label="Conversation with IronSync Coach" aria-live="polite" className="space-y-4 pb-4">{messages.map((m, i) => <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl p-4 text-sm leading-relaxed ${m.role === "user" ? "bg-primary text-background" : "border border-border bg-surface"}`}><span className="mb-2 block text-[10px] font-bold uppercase tracking-widest opacity-60">{m.role === "user" ? "You" : "AI coach"}</span>{m.text.split(/(\*\*[^*]+\*\*)/g).map((part, n) => part.startsWith("**") && part.endsWith("**") ? <strong key={n}>{part.slice(2, -2)}</strong> : part)}</div></div>)}{busy && <p role="status" className="px-2 text-sm text-primary-muted">Coach is thinking…</p>}<div ref={end} /></div>
    <form onSubmit={e => { e.preventDefault(); void send(draft); }} className="sticky bottom-[5.5rem] rounded-2xl border border-border bg-surface p-3 shadow-lg md:bottom-4">
      <label className="mb-3 flex min-h-11 cursor-pointer items-center gap-2 text-xs"><input type="checkbox" disabled={busy} checked={includePlan} onChange={e => setIncludePlan(e.target.checked)} className="h-4 w-4 accent-[#d91f35]" /> Share my training plan & food preferences with Gemini</label>
      {error && <p role="alert" className="mb-3 text-xs leading-relaxed text-accent">{error}</p>}
      <div className="flex items-end gap-2"><textarea aria-label="Message your coach" placeholder="Ask your coach…" disabled={busy || !ready} rows={2} maxLength={1800} value={draft} onChange={e => setDraft(e.target.value)} className="min-h-14 min-w-0 flex-1 resize-none rounded-xl bg-surface-elevated p-3 text-sm outline-none focus:ring-2 focus:ring-accent" /><button type="submit" disabled={busy || !ready || !draft.trim()} aria-label="Send message" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-white disabled:opacity-40"><ArrowUp size={21} /></button></div>
      <p className="mt-2 text-[10px] leading-relaxed text-primary-muted">Messages go to Google Gemini. AI guidance may be wrong; it isn’t a medical assessment. <Link className="underline" href="/privacy">Privacy</Link></p>
    </form>
  </div>;
}
