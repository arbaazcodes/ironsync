// Local development against the PGlite Supabase test double (tests/e2e/supabase-fixture.mjs).
// Starts the fixture and `next dev` on port 3100 with fixture-only credentials, so signed-in
// screens can be exercised without touching the production project.
// Sign in with athlete@example.test / test-password-123.
import { spawn } from "node:child_process";

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54329",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_test_fixture_only",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_fixture_only",
  SUPABASE_SERVICE_ROLE_KEY: "fixture-service",
  MEMBER_SESSION_SECRET: "test-fixture-secret-at-least-thirty-two-characters",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
  GEMINI_API_KEY: "",
};

const children = [
  spawn(process.execPath, ["tests/e2e/supabase-fixture.mjs"], { env, stdio: "inherit" }),
  spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--port", "3100"], { env, stdio: "inherit" }),
];
const stop = () => { for (const child of children) child.kill(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
for (const child of children) child.on("exit", code => { if (code) stop(); });
