"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Trash2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { getSupabase } from "@/lib/supabase/client";
import { clearAccountDeviceData } from "@/lib/account/local-data";
import { primary, secondary } from "./ui";

export function DeleteAccountForm() {
  const { user, isLoading, initializationError } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [localCleared, setLocalCleared] = useState(true);
  const submitting = useRef(false);

  async function removeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !user) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const owner = user.id;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: fields.get("password"), confirmation: fields.get("confirmation") }),
      });
      const result = await response.json().catch(() => null);
      // Remove the password from the DOM after every attempt; never persist it.
      form.reset();
      if (!response.ok || result?.deleted !== true) {
        setError(result?.error || "Deletion could not be confirmed. Sign in again to check your account, or contact support.");
        return;
      }
      setDeleted(true);
      try { await getSupabase()?.auth.signOut({ scope: "local" }); } catch { /* The account is already deleted on the server. */ }
      try {
        const local = clearAccountDeviceData(owner, window.localStorage);
        const session = clearAccountDeviceData(owner, window.sessionStorage);
        setLocalCleared(local && session);
      } catch { setLocalCleared(false); }
    } catch {
      form.reset();
      setError("The connection was interrupted. Sign in again to check whether deletion completed before retrying.");
    } finally { submitting.current = false; setBusy(false); }
  }

  if (deleted) return <div role="status" className="space-y-4 rounded-3xl border border-border bg-surface p-6">
    <ShieldCheck aria-hidden="true" className="h-8 w-8 text-accent" />
    <h2 className="text-xl font-semibold">Your account has been deleted.</h2>
    <p className="text-sm leading-relaxed text-primary-muted">Your IronSync account and linked training records have been removed from the active service. Clear IronSync’s site or app data on your other devices to remove their local copies.</p>
    {!localCleared && <p className="text-sm">This device blocked local cleanup. Clear IronSync’s site or app data to remove its saved drafts.</p>}
    <Link href="/" className={secondary}>Back to IronSync</Link>
  </div>;
  if (isLoading) return <p role="status">Checking your account…</p>;
  if (initializationError) return <p role="alert">Your account could not be verified. Reload this page or contact support.</p>;
  if (!user) return <div className="space-y-4"><p className="text-sm text-primary-muted">Sign in to verify ownership and delete your account. You do not need to complete onboarding.</p><Link className={primary} href="/auth?mode=signin&next=%2Fdelete-account">Sign in to delete my account</Link></div>;
  return <form onSubmit={removeAccount} className="space-y-5 rounded-3xl border border-border bg-surface p-5 sm:p-7">
    <div className="flex items-center gap-3"><Trash2 className="h-5 w-5 text-accent" aria-hidden="true" /><h2 className="text-lg font-semibold">Confirm account deletion</h2></div>
    <p className="break-words text-sm text-primary-muted">You are deleting <strong className="text-primary">{user.email}</strong>. This cannot be undone.</p>
    <label className="block text-sm font-medium" htmlFor="delete-password">Current password<input id="delete-password" name="password" type="password" autoComplete="current-password" maxLength={1024} required disabled={busy} className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" /></label>
    <Link href="/auth?mode=reset&next=%2Fdelete-account" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Forgot your password?</Link>
    <label className="block text-sm font-medium" htmlFor="delete-confirmation">Type DELETE to confirm<input id="delete-confirmation" name="confirmation" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} pattern="DELETE" required disabled={busy} maxLength={6} aria-describedby="delete-warning" className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" /></label>
    <p id="delete-warning" className="text-xs leading-relaxed text-primary-muted">Saved plans, workouts, calendar choices and account details will be removed. Export anything you need before continuing.</p>
    {error && <p role="alert" className="text-sm font-semibold leading-relaxed text-danger">{error}</p>}
    <div className="flex flex-col gap-3 sm:flex-row"><button type="submit" disabled={busy} className={primary + " disabled:cursor-wait disabled:opacity-60"}>{busy ? "Deleting account…" : "Permanently delete my account"}</button>{!busy && <Link href="/dashboard/profile" className={secondary}>Keep my account</Link>}</div>
  </form>;
}
