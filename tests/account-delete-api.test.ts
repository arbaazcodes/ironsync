import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ client: vi.fn(), admin: vi.fn(), reauth: vi.fn(), key: vi.fn(), quota: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: mocks.client }));
vi.mock("@/lib/supabase/admin", () => ({ createServiceClient: mocks.admin }));
vi.mock("@/lib/supabase/client", () => ({ getValidSupabaseKey: mocks.key }));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.reauth }));
vi.mock("@/lib/security/rate-limit", () => ({ consumeRateLimit: mocks.quota }));
import { DELETE } from "@/app/api/account/route";
import { clearAccountDeviceData } from "@/lib/account/local-data";

const user = { id: "owner-a", email: "owner@example.test", factors: [] as { status: string }[] };
const body = { password: "only-a-test-password", confirmation: "DELETE" };
const request = (value: unknown = body, origin: string | null = "http://localhost:3100", contentType = "application/json") => new Request("http://localhost:3100/api/account", { method: "DELETE", headers: { ...(origin ? { origin } : {}), "Content-Type": contentType }, body: JSON.stringify(value) });
function setup() {
  const client = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }), signOut: vi.fn().mockResolvedValue({ error: null }), mfa: { getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({ data: { currentLevel: "aal1" }, error: null }) } } };
  const verification = { auth: { signInWithPassword: vi.fn().mockResolvedValue({ data: { user, session: { access_token: "temporary-verification-token" } }, error: null }), signOut: vi.fn().mockResolvedValue({ error: null }) } };
  const profiles = { select: vi.fn().mockReturnThis(), or: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue({ data: [{ id: user.id, user_id: user.id }], error: null }) };
  const admin = { from: vi.fn().mockReturnValue(profiles), auth: { admin: { signOut: vi.fn().mockResolvedValue({ error: null }), deleteUser: vi.fn().mockResolvedValue({ error: null }) } } };
  mocks.client.mockResolvedValue(client); mocks.reauth.mockReturnValue(verification); mocks.admin.mockReturnValue(admin);
  return { client, verification, admin, profiles };
}
beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co"); mocks.key.mockReturnValue("public-test-key"); mocks.quota.mockResolvedValue({ allowed: true }); });
afterEach(() => { vi.unstubAllEnvs(); });

describe("account deletion API", () => {
  it("rejects missing/cross-origin requests and non-JSON before touching Auth", async () => {
    const { admin } = setup();
    for (const origin of [null, "https://evil.example"]) expect((await DELETE(request(body, origin))).status).toBe(403);
    expect((await DELETE(request(body, undefined, "text/plain"))).status).toBe(415);
    expect(mocks.client).not.toHaveBeenCalled(); expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
  });
  it("requires a verified signed-in identity and explicit exact confirmation", async () => {
    const { client, verification } = setup();
    for (const input of [{ ...body, confirmation: "delete" }, { ...body, userId: "another-user" }, { ...body, email: "another@example.test" }, { ...body, password: "" }, { ...body, password: "x".repeat(9000) }]) expect((await DELETE(request(input))).status).toBe(400);
    client.auth.getUser.mockResolvedValue({ data: { user }, error: { message: "expired" } } as never);
    expect((await DELETE(request())).status).toBe(401);
    expect(verification.auth.signInWithPassword).not.toHaveBeenCalled();
  });
  it("limits password attempts durably and fails closed when quota is unavailable", async () => {
    const { verification, admin } = setup(); mocks.quota.mockResolvedValue({ allowed: false });
    expect((await DELETE(request())).status).toBe(429);
    expect(mocks.quota).toHaveBeenCalledWith("account-delete", user.id, 3, 900);
    mocks.quota.mockRejectedValue(new Error("internal database detail"));
    const response = await DELETE(request()); expect(response.status).toBe(503); expect(await response.text()).not.toContain("internal database");
    expect(verification.auth.signInWithPassword).not.toHaveBeenCalled(); expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
  });
  it("checks MFA assurance when verified factors are present", async () => {
    const { client, admin } = setup(); client.auth.getUser.mockResolvedValue({ data: { user: { ...user, factors: [{ status: "verified" }] } }, error: null });
    expect((await DELETE(request())).status).toBe(403); expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
    client.auth.mfa.getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal2" }, error: null });
    expect((await DELETE(request())).status).toBe(200);
  });
  it("rejects wrong passwords and a reauthentication identity mismatch", async () => {
    const { verification, admin } = setup();
    verification.auth.signInWithPassword.mockResolvedValue({ data: { user: null, session: null }, error: { message: "sensitive auth error" } } as never);
    let response = await DELETE(request()); expect(response.status).toBe(403); expect(await response.text()).not.toContain("sensitive");
    verification.auth.signInWithPassword.mockResolvedValue({ data: { user: { ...user, id: "another-user" }, session: { access_token: "other-token" } }, error: null });
    response = await DELETE(request()); expect(response.status).toBe(403);
    expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled(); expect(admin.auth.admin.signOut).not.toHaveBeenCalled();
    expect(verification.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("uses an isolated anon client, revokes sessions, then deletes only the verified owner", async () => {
    const { verification, admin, client } = setup(); const response = await DELETE(request());
    expect(response.status).toBe(200); expect(await response.json()).toEqual({ deleted: true });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.reauth).toHaveBeenCalledWith("https://example.supabase.co", "public-test-key", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    expect(verification.auth.signInWithPassword).toHaveBeenCalledWith({ email: user.email, password: body.password });
    expect(admin.auth.admin.signOut).toHaveBeenCalledWith("temporary-verification-token", "global");
    expect(admin.auth.admin.deleteUser).toHaveBeenCalledWith(user.id, false);
    expect(admin.auth.admin.signOut.mock.invocationCallOrder[0]).toBeLessThan(admin.auth.admin.deleteUser.mock.invocationCallOrder[0]);
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("blocks ambiguous legacy profile ownership in either FK direction before revoking sessions", async () => {
    const { profiles, admin, verification } = setup();
    for (const profile of [{ id: user.id, user_id: "another-user" }, { id: "another-user", user_id: user.id }]) {
      profiles.limit.mockResolvedValue({ data: [profile], error: null });
      const response = await DELETE(request()); expect(response.status).toBe(409);
      expect((await response.json()).error).toContain("not deleted");
    }
    expect(profiles.or).toHaveBeenCalledWith(`id.eq.${user.id},user_id.eq.${user.id}`);
    expect(admin.auth.admin.signOut).not.toHaveBeenCalled(); expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
    expect(verification.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("fails closed if the legacy profile ownership check cannot run", async () => {
    const { profiles, admin } = setup(); profiles.limit.mockResolvedValue({ data: null, error: { message: "internal schema detail" } } as never);
    const response = await DELETE(request()); expect(response.status).toBe(503); expect(await response.text()).not.toContain("schema detail");
    expect(admin.auth.admin.signOut).not.toHaveBeenCalled(); expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
  });
  it("permits accounts without a legacy profile or with an unset secondary owner", async () => {
    const { profiles } = setup();
    profiles.limit.mockResolvedValue({ data: [], error: null }); expect((await DELETE(request())).status).toBe(200);
    profiles.limit.mockResolvedValue({ data: [{ id: user.id, user_id: null }], error: null } as never); expect((await DELETE(request())).status).toBe(200);
  });
  it("never deletes if session revocation fails, and reports deletion failure honestly", async () => {
    const { admin } = setup(); admin.auth.admin.signOut.mockResolvedValue({ error: { message: "secret" } } as never);
    expect((await DELETE(request())).status).toBe(503); expect(admin.auth.admin.deleteUser).not.toHaveBeenCalled();
    admin.auth.admin.signOut.mockResolvedValue({ error: null }); admin.auth.admin.deleteUser.mockResolvedValue({ error: { message: "storage ownership detail" } } as never);
    const response = await DELETE(request()); expect(response.status).toBe(503); const result = await response.json(); expect(result.deleted).toBeUndefined(); expect(result.error).toContain("not deleted"); expect(result.error).not.toContain("storage");
  });
  it("reports successful deletion even if subsequent cookie cleanup fails", async () => {
    const { client } = setup(); client.auth.signOut.mockRejectedValue(new Error("user deleted"));
    expect((await DELETE(request())).status).toBe(200);
  });
});

describe("account device-data cleanup", () => {
  function storage(entries: Record<string, string>) {
    const data = new Map(Object.entries(entries));
    return { get length() { return data.size; }, key: (i: number) => [...data.keys()][i] || null, getItem: (key: string) => data.get(key) ?? null, removeItem: (key: string) => { data.delete(key); }, data };
  }
  it("clears current/legacy owner caches without touching other accounts or theme", () => {
    const own = ["ironsync_workout_v1:owner-a", "ironsync_workout_v1:owner-a:backup:123", "ironsync:builder:owner-a:squat", "ironsync:exercise-filters:owner-a:legs", "ironsync:selection:owner-a", "ironsync:coach:v1:owner-a", "ironsync:coach:v2:owner-a", "ironsync:preferences:v2:owner-a", "ironsync:program-updated:owner-a", "ironsync_user_profile_cache_owner-a", "ironsync_check_ins_owner-a", "ironsync_exports_owner-a", "ironsync_reminders_owner-a", "ironsync_plans_history_owner-a", "ironsync_completed_plan-a_Monday"];
    const other = ["ironsync_workout_v1:owner-ab", "ironsync_workout_v1:owner-ab:backup:123", "ironsync:coach:v2:owner-b", "ironsync-theme", "ironsync:explore-view:v1"];
    const store = storage({ ...Object.fromEntries([...own, ...other].map((key) => [key, "data"])), ironsync_cached_active_plan: JSON.stringify({ userId: "owner-a", id: "plan-a" }) });
    expect(clearAccountDeviceData("owner-a", store)).toBe(true); expect([...store.data.keys()].sort()).toEqual(other.sort());
  });
  it("preserves another account's legacy plan and reports blocked storage", () => {
    const store = storage({ ironsync_cached_active_plan: JSON.stringify({ userId: "owner-b", id: "plan-b" }) });
    expect(clearAccountDeviceData("owner-a", store)).toBe(true); expect(store.length).toBe(1);
    expect(clearAccountDeviceData("owner-a", { ...store, key: () => { throw new Error("blocked"); } })).toBe(false);
  });
});
