import { test, expect } from "@playwright/test";
test("public signup, recovery and protected routes", async ({ page }) => {
  await page.goto("/onboarding", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/onboarding/);
  await page.goto("/auth?mode=signup", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Name", { exact: true }).fill("New Athlete");
  await page.getByLabel("Email", { exact: true }).fill("new@example.test");
  await page.getByLabel("Password", { exact: true }).fill("test-password-123");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Check your email");
  await page.goto("/auth?mode=signin", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email", { exact: true }).fill("athlete@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("password reset link");
  await page.goto("/dashboard/workout", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/auth\?mode=signin/);
  expect((await page.request.get("/api/workouts")).status()).toBe(401);
  expect((await page.request.post("/api/coach", { data: { message: "hello" } })).status()).toBe(401);
});
test("consumer sign-in, plan, guided set persistence, offline recovery, partial save and account isolation", async ({ page, browser }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/auth?mode=signin", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email", { exact: true }).fill("athlete@example.test");
  await page.getByLabel("Password", { exact: true }).fill("test-password-123");
  await page.locator("form").getByRole("button", { name: "Sign in", exact: true }).click();
  // A new account has no plan yet, so it is sent to onboarding.
  await expect(page).toHaveURL(/onboarding/);
  const today = new Date().getDay();
  const trainingDays = [today, (today + 2) % 7, (today + 4) % 7];
  const saved = await page.request.post("/api/program", { data: { expectedRevision: 0, preferences: {
    goal: "muscle_gain", age: 28, heightCm: 175, weightKg: 70, sex: "male", experience: "beginner", focus: "full_body",
    equipment: ["dumbbells"], trainingDays, duration: 45, activity: "mixed", diet: "vegetarian", meals: 4, allergies: [],
    needsProfessionalGuidance: false, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } } });
  expect(saved.status()).toBe(200);
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page).toHaveURL(/dashboard\/workout/);
  await page.getByRole("button", { name: /Let.s begin/ }).click();
  const status = page.getByRole("status").filter({ hasText: /sets$/ });
  const logFirstSet = async () => {
    const resume = page.getByRole("button", { name: "Continue workout", exact: true });
    if (await resume.isVisible().catch(() => false)) await resume.click();
    const skipRest = page.getByRole("button", { name: /Skip rest/ });
    if (await skipRest.isVisible().catch(() => false)) await skipRest.click();
    const ready = page.getByRole("button", { name: /I.m ready/ });
    await ready.or(page.getByLabel(/Reps performed|Seconds performed/)).first().waitFor();
    if (await ready.isVisible().catch(() => false)) await ready.click();
    const reps = page.getByLabel(/Reps performed|Seconds performed/);
    await reps.fill("12");
    const weight = page.getByLabel(/Weight \(/);
    if (await weight.count()) await weight.fill("10");
    await page.getByRole("button", { name: /Log set & rest|Confirm & continue/ }).click();
  };
  await logFirstSet();
  await expect(status).toContainText("1/");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(status).toContainText("1/");
  await expect.poll(async () => (await (await page.request.get("/api/workouts")).json()).sessions.length).toBe(1);
  // Cloud failures keep the set on this device and recover after a retry.
  await page.route("**/api/workouts", route => route.fulfill({ status: 503, contentType: "application/json", body: '{"error":"Simulated offline cloud"}' }));
  const skip = page.getByRole("button", { name: /Skip rest/ });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await logFirstSet();
  await expect(status).toContainText("2/");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(status).toContainText("2/");
  await page.unroute("**/api/workouts");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(status).toContainText("2/");
  // End early and save a partial session.
  const pause = page.getByRole("button", { name: "Pause workout" });
  if (await pause.isVisible().catch(() => false)) await pause.click();
  await page.getByRole("button", { name: "End session early" }).click();
  await page.getByRole("button", { name: "Just right", exact: true }).click();
  await page.getByRole("button", { name: /Save partial session/ }).click();
  await expect(page.getByText("Workout saved", { exact: false }).first()).toBeVisible();
  await expect.poll(async () => {
    const history = await (await page.request.get("/api/workouts")).json();
    return history.sessions[0]?.session.status;
  }).toBe("completed");
  await page.screenshot({ path: "test-results/workout-completed-mobile.png", fullPage: true });
  // A normal consumer remains blocked from the admin UI/API even if its lookup errors.
  await page.goto("/admin/members", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/login\?tab=admin/);
  expect((await page.request.get("/api/admin/members")).status()).toBe(401);
  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto("/auth?mode=signin", { waitUntil: "domcontentloaded" });
  await other.getByLabel("Email", { exact: true }).fill("other@example.test");
  await other.getByLabel("Password", { exact: true }).fill("test-password-123");
  await other.locator("form").getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(other).toHaveURL(/onboarding/);
  const otherHistory = await (await other.request.get("/api/workouts")).json();
  expect(otherHistory.sessions).toEqual([]);
  await context.close();
  expect(errors).toEqual([]);
});
