import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { getValidSupabaseKey } from "@/lib/supabase/client";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { readLimitedJson } from "@/lib/security/request";

export const dynamic = "force-dynamic";
const schema = z.object({ password: z.string().min(1).max(1024), confirmation: z.literal("DELETE") }).strict();
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function DELETE(request: Request) {
  // Unlike read endpoints, this irreversible cookie-authenticated action requires Origin.
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "Invalid origin." }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return json({ error: "Send a JSON confirmation." }, 415);
  let reauth: ReturnType<typeof createClient> | null = null;
  let revoked = false;
  try {
    const client = await createServerSupabaseClient();
    if (!client) return json({ error: "Sign in before deleting your account." }, 401);
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user?.email) return json({ error: "Sign in before deleting your account." }, 401);
    const body = schema.safeParse(await readLimitedJson(request, 8192).catch(() => null));
    if (!body.success) return json({ error: "Enter your current password and type DELETE to confirm." }, 400);
    const quota = await consumeRateLimit("account-delete", user.id, 3, 900);
    if (!quota.allowed) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
    if (user.factors?.some((factor) => factor.status === "verified")) {
      const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error || assurance.data?.currentLevel !== "aal2")
        return json({ error: "Complete two-factor sign-in before deleting your account. Contact support if you need help." }, 403);
    }
    const admin = createServiceClient();
    const key = getValidSupabaseKey();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!admin || !key || !url) return json({ error: "Account deletion is unavailable. Please try later." }, 503);
    // Never sign in on the service-role singleton or replace the browser's session.
    reauth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const verified = await reauth.auth.signInWithPassword({ email: user.email, password: body.data.password });
    if (verified.error || verified.data.user?.id !== user.id || !verified.data.session?.access_token)
      return json({ error: "Your password could not be verified. Try again or reset your password." }, 403);
    // Legacy profiles have two auth-user FKs. RLS alone hides a conflicting
    // profile owned by another id but pointing its user_id at this user.
    // There can be only one unambiguous matching row (the id is a primary key),
    // so two relevant rows suffice to detect every ambiguous-ownership case.
    const profiles = await admin.from("profiles").select("id,user_id")
      .or(`id.eq.${user.id},user_id.eq.${user.id}`).limit(2);
    if (profiles.error || !profiles.data)
      return json({ error: "Your account data could not be checked safely. Your account was not deleted. Please contact support." }, 503);
    if (profiles.data.some((profile) => profile.user_id !== null && profile.user_id !== profile.id))
      return json({ error: "Your account has a legacy profile link that needs review. Your account was not deleted. Please contact support." }, 409);
    // Revoke refresh sessions first. Existing access JWTs may live until expiry;
    // owned rows are removed by FK cascades and APIs continue to verify getUser().
    const signOut = await admin.auth.admin.signOut(verified.data.session.access_token, "global");
    if (signOut.error) return json({ error: "Your sessions could not be secured. Your account was not deleted. Try again." }, 503);
    revoked = true;
    const deleted = await admin.auth.admin.deleteUser(user.id, false);
    if (deleted.error) return json({ error: "Your account was not deleted. Sign in again and retry, or contact support." }, 503);
    // Cookie cleanup is best effort after the irreversible server operation.
    try { await client.auth.signOut({ scope: "local" }); } catch { /* The client also clears its local session. */ }
    return json({ deleted: true });
  } catch {
    return json({ error: revoked ? "Your sessions were signed out. Sign in again to check your account, or contact support." : "Account deletion is unavailable. Please try again." }, 503);
  } finally {
    // A failed/rejected attempt must not leave its isolated verification session behind.
    if (reauth && !revoked) {
      try { await reauth.auth.signOut({ scope: "local" }); } catch { /* Do not log credentials or Auth responses. */ }
    }
  }
}
