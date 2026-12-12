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
    <PageHeading eyebrow="Powered by Gemini" title="Coach" action={<button disabled={busy} onClick={() => { setMessages([]); setError(""); setDraft(""); }} className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-bold hover:bg-surface-hover disabled:opacity-40"><RotateCcw size={16} aria-hidden="true" /> New chat</button>} />
    <div className="mb-5 flex items-center gap-3 rounded-[24px] bg-ink p-4 text-on-ink"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-on-brand"><MessageCircle size={23} aria-hidden="true" /></span><div><h2 className="text-sm font-bold">IronSync Coach</h2><p className="mt-0.5 text-xs text-ink-muted">Training questions, whenever you need a hand.</p></div><Sparkles className="ml-auto shrink-0 text-brand" size={20} aria-hidden="true" /></div>
    {!messages.length && <div className="py-5"><p className="font-display text-3xl font-bold leading-none">What are we working on?</p><p className="mt-2 text-sm text-primary-muted">Ask in English, Hindi or Hinglish.</p><div className="mt-5 space-y-2">{prompts.map(({ text, icon: Icon }) => <button key={text} disabled={!ready || busy} onClick={() => void send(text)} className="pressable flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left text-sm font-semibold shadow-card hover:border-border-hover disabled:opacity-50"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-muted text-accent"><Icon size={18} aria-hidden="true" /></span>{text}</button>)}</div></div>}
    <div role="log" aria-label="Conversation with IronSync Coach" aria-live="polite" className="space-y-4 pb-4">{messages.map((m, i) => <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl p-4 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-md bg-primary text-background" : "rounded-bl-md border border-border bg-surface"}`}><span className="mb-2 block text-[11px] font-bold uppercase tracking-widest opacity-60">{m.role === "user" ? "You" : "AI coach"}</span>{m.text.split(/(\*\*[^*]+\*\*)/g).map((part, n) => part.startsWith("**") && part.endsWith("**") ? <strong key={n}>{part.slice(2, -2)}</strong> : part)}</div></div>)}{busy && <p role="status" className="flex items-center gap-2 px-2 text-sm text-primary-muted"><span className="flex gap-1" aria-hidden="true"><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:120ms]" /><span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:240ms]" /></span>Coach is thinking…</p>}<div ref={end} /></div>
    <form onSubmit={e => { e.preventDefault(); void send(draft); }} className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] rounded-[22px] border border-border bg-surface p-3 shadow-float md:bottom-4">
      <label className="mb-3 flex min-h-11 cursor-pointer items-center gap-2 text-xs"><input type="checkbox" disabled={busy} checked={includePlan} onChange={e => setIncludePlan(e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" /> Share my training plan & food preferences with Gemini</label>
      {error && <p role="alert" className="mb-3 text-xs font-semibold leading-relaxed text-danger">{error}</p>}
      <div className="flex items-end gap-2"><textarea aria-label="Message your coach" placeholder="Ask your coach…" disabled={busy || !ready} rows={2} maxLength={1800} value={draft} onChange={e => setDraft(e.target.value)} className="min-h-14 min-w-0 flex-1 resize-none rounded-xl bg-surface-elevated p-3 text-base outline-none focus:ring-2 focus:ring-accent/40" /><button type="submit" disabled={busy || !ready || !draft.trim()} aria-label="Send message" className="pressable flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-on-brand disabled:opacity-40"><ArrowUp size={21} aria-hidden="true" /></button></div>
      <p className="mt-2 text-[11px] leading-relaxed text-primary-muted">Messages go to Google Gemini. AI guidance may be wrong; it isn’t a medical assessment. <Link className="underline" href="/privacy">Privacy</Link></p>
    </form>
  </div>;
}
