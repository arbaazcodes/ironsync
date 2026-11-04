"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import { getSupabase } from "@/lib/supabase/client";
import { getAuthCallbackUrl } from "@/lib/config/site";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

export function AuthCard({
  initialMode = "signup",
  next = "/dashboard",
  callbackError = false,
  headingLevel = 1,
}: {
  initialMode?: "signup" | "signin" | "reset";
  next?: string;
  callbackError?: boolean;
  headingLevel?: 1 | 2;
}) {
  const router = useRouter();
  const {
    user,
    isLoading,
    isConfigured,
    initializationError,
    signUpWithEmail,
    signInWithEmail,
  } = useAuth();
  const [mode, setMode] = useState<"signup" | "signin" | "reset">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    callbackError
      ? "This link expired or could not be verified. Sign in or request a new confirmation email."
      : "",
  );
  const [message, setMessage] = useState("");
  const destination = safeRedirectPath(next);
  useEffect(() => {
    if (!isLoading && user && mode !== "reset") {
      router.replace(destination);
      router.refresh();
    }
  }, [user, isLoading, destination, router, mode]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "reset") {
        const client = getSupabase();
        if (!client) throw new Error("Account service unavailable.");
        const result = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: getAuthCallbackUrl() + "?next=/auth/update-password",
        });
        if (result.error) throw result.error;
        setMessage(
          "If this account exists, a password reset link is on its way. Check your inbox and spam folder.",
        );
      } else {
        const result =
          mode === "signup"
            ? await signUpWithEmail(email, password, name)
            : await signInWithEmail(email, password);
        if (result.error) throw result.error;
        if (result.requiresEmailConfirmation) {
          setMessage(
            "Check your email to confirm your account, then sign in to choose your goals and build your plan.",
          );
        } else {
          router.replace(destination);
          router.refresh();
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const client = getSupabase();
      if (!client) throw new Error("Account service unavailable.");
      const { error } = await client.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: getAuthCallbackUrl() },
      });
      if (error) throw error;
      setMessage("If confirmation is pending, a new link is on its way.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const input =
    "w-full rounded-xl border border-border bg-background p-3 text-primary";
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 space-y-5 sm:p-7">
      {mode !== "reset" && <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-elevated p-1" aria-label="Account options">
        {(["signin", "signup"] as const).map(option => <button key={option} type="button" disabled={busy || isLoading} aria-label={option === "signin" ? "Choose sign in" : "Choose create account"} aria-pressed={mode === option} onClick={() => { setMode(option); setError(""); setMessage(""); setShowPassword(false); }} className={`min-h-11 rounded-lg text-sm font-bold ${mode === option ? "bg-primary text-background shadow-sm" : "text-primary-muted"}`}>{option === "signin" ? "Sign in" : "Join IronSync"}</button>)}
      </div>}
      <div>
        <Heading className="text-2xl font-bold">
          {mode === "signup"
            ? "Let’s get you started"
            : mode === "reset"
              ? "Reset your password"
              : "Welcome back"}
        </Heading>
      </div>
      {!isConfigured && (
        <p role="alert">
          Account service is unavailable. Please try again later.
        </p>
      )}
      {initializationError && (
        <div className="rounded-xl border border-border p-4">
          <p role="alert" className="text-sm">
            {initializationError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 min-h-11 text-sm font-bold text-accent"
          >
            Reload securely
          </button>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && (
          <label className="block">
            Name
            <input
              disabled={busy || isLoading}
              className={input}
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
        )}
        <label className="block">
          Email
          <input
            disabled={busy || isLoading}
            className={input}
            type="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        {mode !== "reset" && (
          <label className="block">
            Password
            <div className="relative"><input
              disabled={busy || isLoading}
              aria-label="Password"
              aria-describedby={mode === "signup" ? "password-help" : undefined}
              className={input + " pr-12"}
              type={showPassword ? "text" : "password"}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              minLength={mode === "signup" ? 12 : 1}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)} className="absolute right-1 top-0 flex h-12 w-11 items-center justify-center text-primary-muted">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            {mode === "signup" && (
              <span id="password-help" className="text-xs text-primary-muted">
                Use at least 12 characters.
              </span>
            )}
          </label>
        )}
        {error && (
          <p role="alert" className="text-red-400">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-accent">
            {message}
          </p>
        )}
        <button
          disabled={busy || isLoading || !isConfigured}
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#d91f35] p-3 font-bold text-white disabled:opacity-50"
        >
          {busy
            ? "Please wait…"
            : mode === "signup"
              ? "Create account"
              : mode === "reset"
                ? "Send reset link"
                : "Sign in"}
          {!busy && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </form>
      <div className="flex flex-wrap gap-4 text-sm">
        {mode === "reset" && <button
          disabled={busy || isLoading}
          onClick={() => {
            setMode("signin");
            setError("");
            setMessage("");
          }}
        >
          Back to sign in
        </button>}
        {mode === "signin" && (
          <button
            disabled={busy || isLoading}
            onClick={() => {
              setMode("reset");
              setError("");
              setMessage("");
            }}
          >
            Forgot password?
          </button>
        )}
        {message && mode === "signup" && <button disabled={busy || isLoading || !isConfigured} onClick={resend}>
          Resend confirmation
        </button>}
      </div>
      {mode === "signup" && <p className="text-xs text-primary-muted">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="underline">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline">
          privacy policy
        </Link>
        .
      </p>}
    </section>
  );
}
