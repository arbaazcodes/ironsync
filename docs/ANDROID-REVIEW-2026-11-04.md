# Android release and account-deletion review — 4 November 2026

## Release state

The native candidate is `com.ironsync.app`, version `1.1.2` / code `4`, min SDK
24 and target/compile SDK 36. Version-code availability in Play Console is not
verified. This document separates source review
from device evidence. The earlier signed 1.1.1 artifacts are historical and are
not overwritten. The new signed candidate and fresh native smoke evidence are
in `build/android-release-20261104-105720-320/`. The user chose signed build and
report delivery for now; the updated web application was not deployed live.

Android Studio is installed at `C:/Program Files/Android/Android Studio`.
Its JBR bootstrap reports Java 25.0.3; the checked-in Gradle daemon criteria
request JetBrains Java 21 and the app compiles Java 21 source. SDK platforms
36 and 37.0, build tools 35.0.0 and 36.0.0, and the `IronSync_API_36` AVD are
installed. No ADB device was connected during the initial review.
Signing properties exist under `%LOCALAPPDATA%/IronSync/signing/`; no secret
contents were printed, replaced or included in documentation.

## Fixes made

- `scripts/build-android-release.ps1` now writes a new timestamped output
  directory, rejects existing output destinations, temporarily clears the
  local-preview URL, restores the previous environment, and runs Gradle with
  two workers by default and `--no-daemon`.
- Debug Android instrumentation now recognizes `com.ironsync.app.dev`, its
  namespaced receiver permission and allowed loopback preview URL. It no
  longer incorrectly treats a debug installation as the release package.
  Release assertions remain strict; the separate R8 release smoke runner is
  unchanged.
- Profile links to the public `/delete-account` page, available without
  onboarding. Deletion requires the current password and the exact `DELETE`
  confirmation. Reset-password deep links now work even while signed in.

## Native source checks

The release manifest allows Internet access only, disables cleartext traffic,
backup and device-transfer copies, and uses a non-exported FileProvider.
The WebView disables file/content access, geolocation, mixed content and
automatic popup windows; media requires a user gesture. Release builds disable
debugging and enable R8/resource shrinking. Missing release signing fails the
build rather than falling back to a debug key.

The native Back listener reads the current path, closes active dialogs, lets
the workout screen handle its cancelable Back event, minimizes at root screens
and removes listeners on cleanup. The main activity uses `adjustResize` for
the keyboard. These are source checks, not a new device keyboard/lifecycle test.

## Account deletion and data scope

`DELETE /api/account` requires an exact same-origin JSON request, verifies the
cookie session with `getUser()`, bounds the request body and accepts no target
user ID or email. A durable service-side quota limits attempts to three in
15 minutes. Current-password verification uses a fresh public Supabase client
without persistence/refresh, compares its verified user ID to the signed-in
owner and requires AAL2 for accounts with verified MFA factors. The service
client never signs in as the user. Sessions are revoked before server-only
hard deletion; unsuccessful verification sessions are discarded. Passwords,
tokens and Supabase error payloads are not logged or sent back to the browser.
Before revocation, a service-side check inspects both legacy profile FK
directions. Conflicting ownership or an unavailable ownership check blocks
deletion without changing any legacy record.

The repository schema/migrations have auth-user deletion cascades for profiles,
plans, check-ins, exports, reminders, gym-admin membership, training program
versions, calendar overrides and workout sessions. Legacy plan workouts/meals
cascade through plans. Separate gym members use `created_by ON DELETE SET NULL`
and are retained; they must not be deleted by matching an email. No application
upload to Supabase Storage was found in the reviewed code. This is repository
evidence, not a live database or bucket inventory.

On success the UI signs out locally and removes only the deleting owner's
workout draft/backups, onboarding draft, builder/selection/filter state, coach
conversation and verified legacy account caches on that device. Other accounts,
theme and sound settings are preserved. Downloaded files, other devices and
separate gym records are not claimed to be erased. Privacy text discloses provider
logs/backups, temporary rate counters and previously processed Gemini requests.
Supabase access JWTs may remain valid until expiry even after session revocation;
API identity checks and deleted ownership FKs are still required.

## Verification

- Account API and local-cleanup unit tests: 13 passed, including ambiguous
  legacy profile ownership and an unavailable ownership check.
- `tsc --noEmit --incremental false`: passed after the implementation.
- PowerShell release-script syntax parsing: passed.
- Existing-artifact output-directory guard: passed before any build command.
- Added isolated PGlite tests executing the real repository table definitions
  and current security/program migrations to validate deletion cascades and
  stale-subject write rejection: one test passed. Initial parallel execution
  hit system memory pressure before assertions; a single-worker rerun with a
  512 MB Node heap and one WASM compilation task passed. The WASM flag must be
  passed to Node and Vitest's `--execArgv`, not through `NODE_OPTIONS`.
- No live account deletion or user-data mutation was performed for this review.
- Gradle signed release APK/AAB, release instrumentation APK and lint: passed
  (`BUILD SUCCESSFUL in 2m 20s`, 258 actionable tasks). Lint had no blocking
  errors; 14 findings remain in the saved report. Existing AGP/Gradle
  deprecations remain for a future toolchain upgrade.
- APK signing verified (v2, RSA 3072); AAB reported `jar verified.`; bundletool
  1.18.3 validation passed. The Android upload certificate is self-signed;
  Java 25's jarsigner also reports ZIP/JarInputStream layout warnings, preserved
  in `aab-signature.txt`. No signature verification or bundle-validation failure
  occurred. No private signing material was copied into the archive.
- Fresh native release smoke: **3/3 passed** on the API 36 `IronSync_API_36`
  system image, serial `emulator-5580`. The run used a separate new data
  directory/image, no snapshots, 1536 MB RAM and two CPU cores. The original
  AVD's account data was preserved; the clean image had no IronSync installation
  before this test. Checks cover release permissions/flags, packaged production
  recovery URL and hardened WebView settings before/after activity recreation.
- `build-info.json` was marked `releaseTestsPassed: true` only after the current
  run printed `OK (3 tests)`. This is unauthenticated native smoke evidence, not
  a live workout-saving, sign-in, offline-sync or navigation acceptance test.
- APK contains zero native `.so` libraries. No ELF page-alignment repair was
  needed; a dedicated 16 KB device test is separate evidence.

## Delivered artifacts

Directory: `D:/Projects/IronSync/build/android-release-20261104-105720-320/`.

| File | Purpose | Size |
| --- | --- | --- |
| `IronSync-1.1.2-release.apk` | Signed direct-install candidate | 0.90 MiB |
| `IronSync-1.1.2-release.aab` | Signed Play upload candidate; no upload performed | 1.34 MiB |
| `mapping.txt` | R8 crash deobfuscation mapping | Preserve with this release |
| `build-info.json`, `SHA256SUMS.txt` | Build metadata and artifact integrity | — |
| `device-tests.txt` | Current isolated-emulator 3/3 result | — |
| `apk-signature.txt`, `aab-signature.txt`, `bundle-validation.txt`, `lint-results-release.html` | Native verification records | — |

SHA-256:

```text
b3d53f26b14deda6f35aedc24a7e0d003ce44932598b4c8d3ebb4965afc9f881  IronSync-1.1.2-release.apk
9b4314a6ffc6ac83ad124eee34df6e8aab7bfdd644d65709d2e0e162df67f612  IronSync-1.1.2-release.aab
```

## Build command

After the web verification and deployment gate, from `D:/Projects/IronSync`:

```powershell
./scripts/build-android-release.ps1 `
  -Bundletool build/bundletool-all-1.18.3.jar `
  -MaxWorkers 2
```

Add `-DeviceSerial emulator-5554` only after verifying that serial belongs to the
intended emulator. The script uses `adb install -r` and never uninstalls an app
to overcome signing conflicts. Preserve the emitted directory, mapping, hashes
and signature reports together. Check Play Console's version-code availability
before upload; this review does not assume code 4 is available there.

## Remaining distribution gates

1. Deploy the reviewed web code and verify the production URL. The APK loads
   `https://www.ironsync.online/mobile`; rebuilding it does not deploy web changes.
2. Complete authenticated native workout/restart/offline/navigation testing,
   then an internal-track pre-launch report. Source and unit tests cannot
   substitute for that evidence.
3. Verify live deletion cascades read-only, then acceptance-test deletion on a
   disposable staging account. Confirm the support inbox is monitored and add
   the public deletion URL to Play Console's Data safety answers.
4. Resolve the remote-shell architecture. Capacitor documents `server.url` for
   live reload, not production. The current shell needs network access to load
   its UI and includes only a local reconnect screen. A bundled mobile frontend
   with authenticated API calls remains the production follow-up.
5. Complete Play listing, reviewer access, privacy/Data safety/health declarations,
   signing backup and any account-specific testing/identity requirements. No
   Play Console upload or rollout is part of this review.

## Primary references checked

- [Google Play account-deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Android signing documentation](https://developer.android.com/studio/publish/app-signing)
- [Capacitor configuration](https://capacitorjs.com/docs/config)
- [Supabase server-side user deletion](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser)
- [Supabase session revocation](https://supabase.com/docs/reference/javascript/auth-admin-signout)
- [Supabase password sign-in](https://supabase.com/docs/reference/javascript/auth-signinwithpassword)
