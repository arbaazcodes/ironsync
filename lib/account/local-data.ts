type AccountStorage = Pick<Storage, "length" | "key" | "removeItem" | "getItem">;

/** Clear only this account's drafts/caches, leaving other accounts and app preferences alone. */
export function clearAccountDeviceData(owner: string, storage: AccountStorage): boolean {
  if (!owner) return false;
  const exact = new Set([
    `ironsync_workout_v1:${owner}`,
    `ironsync:preferences:v2:${owner}`,
    `ironsync:coach:v1:${owner}`, `ironsync:coach:v2:${owner}`,
    `ironsync:selection:${owner}`, `ironsync:program-updated:${owner}`,
    `ironsync_check_ins_${owner}`, `ironsync_user_profile_cache_${owner}`,
    `ironsync_reminders_${owner}`, `ironsync_exports_${owner}`, `ironsync_plans_history_${owner}`,
  ]);
  const prefixes = [`ironsync_workout_v1:${owner}:backup:`, `ironsync:builder:${owner}:`, `ironsync:exercise-filters:${owner}:`];
  try {
    const plan = JSON.parse(storage.getItem("ironsync_cached_active_plan") || "null");
    if (plan?.userId === owner) {
      exact.add("ironsync_cached_active_plan");
      if (typeof plan.id === "string" && plan.id) prefixes.push(`ironsync_completed_${plan.id}_`);
    }
  } catch { /* An invalid legacy cache is not evidence that it belongs to this owner. */ }
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && (exact.has(key) || prefixes.some((prefix) => key.startsWith(prefix)))) keys.push(key);
    }
    keys.forEach((key) => storage.removeItem(key));
    return true;
  } catch { return false; }
}
