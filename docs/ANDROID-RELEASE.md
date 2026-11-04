# IronSync Android release

> **4 November 2026 release candidate:** signed **1.1.2 (4)** APK/AAB, lint, signature/bundle validation and **3/3 isolated API 36 release smoke tests passed**. Artifacts are in `build/android-release-20261104-105720-320/`; see [the current review](ANDROID-REVIEW-2026-11-04.md). The user chose build/report delivery; the updated web code was not deployed live. The script preserves older archives, clears preview URLs during sync and bounds Gradle workers. Older verification results below remain historical.

> **Trainer redesign update (26 October 2026):** the current trainer implementation and release limits are documented in [the implementation report](TRAINER-IMPLEMENTATION-2026-10-26.md). `build/android-dev/IronSync-trainer-dev.apk` is a separate `com.ironsync.app.dev` local preview. The older signed 1.1.1 files described below do not publish the new web interface. No new Play submission occurred during this redesign.

Package `com.ironsync.app`, candidate version **1.1.2 (4)**, minimum Android 7 /
API 24, target Android 16 / API 36. The older verified archive is version 1.1.1
(3); see the current review for fresh build results. Version-code availability
in Play Console is not verified. A signed binary does not by itself complete
Google Play's publication requirements.

## Build and verify on Windows

Install project dependencies with `npm ci`. Android Studio's JBR and Android SDK
are used by default. The repository contains the Gradle wrapper.

```powershell
./scripts/build-android-release.ps1 `
  -Bundletool build/bundletool-all-1.18.3.jar `
  -DeviceSerial emulator-5554 `
  -MaxWorkers 2
```

Download bundletool only from the [official Google releases](https://github.com/google/bundletool/releases).
The 1.18.3 download used for verification has SHA-256
`a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`.
Omitting `-Bundletool` or `-DeviceSerial` skips that check and records the omission
in `build-info.json`. Never treat a skipped check as passing.

The script synchronizes Capacitor assets, builds the minified APK and AAB, runs
release lint, verifies both signatures, validates the bundle when supplied,
and optionally installs and runs three native release smoke tests. It rejects
zero executed tests. New outputs are in `build/android-release-<UTC timestamp>/`.
Use `-OutputDirectory <new-path>` for an explicit destination; an existing path
is rejected before building so prior APKs, AABs and reports are preserved.
The older `build/android-release/` archive is left intact. Each new archive contains:

- `IronSync-1.1.2-release.aab`: Play Console upload candidate.
- `IronSync-1.1.2-release.apk`: direct installation for testing.
- `mapping.txt`: preserve with each release for deobfuscating R8 stack traces.
- `SHA256SUMS.txt`, `build-info.json`, signature, lint, bundle and device reports.
- `upload-certificate.pem`: public certificate only, when available locally.

The application loads `https://www.ironsync.online/mobile`. Deploy and verify web
changes separately; a new APK does not publish Next.js changes. The native shell
includes a local reconnect page, not a bundled offline copy of the whole app.
The script temporarily removes `IRONSYNC_DEV_SERVER_URL` for Capacitor sync and
restores the caller's environment afterwards. Gradle also checks the packaged
URL and fails if it is not the approved HTTPS production endpoint.

## Signing key

The user authorized creation of a new upload key. On this workstation, the
keystore and protected properties are under
`%LOCALAPPDATA%/IronSync/signing/`. Alias: `ironsync-upload`.
Both files are outside Git and restricted to the Windows owner and SYSTEM.
Back up **both the keystore and signing properties** securely before the first
Play upload; do not place them in a public release archive or paste them in chat.

Gradle reads signing properties in this order:

1. `IRONSYNC_SIGNING_PROPERTIES` environment variable, when set.
2. `android/signing.properties`, when present.
3. `%LOCALAPPDATA%/IronSync/signing/signing.properties`.

Required properties: `storeFile`, `storePassword`, `keyAlias`, `keyPassword`.
The build fails when release signing is absent. There is no debug-key fallback.
Google Play App Signing separates the upload key from the distribution signing
key; see [Android signing documentation](https://developer.android.com/studio/publish/app-signing).

An existing debug-signed installation cannot be upgraded with the release APK.
`adb install -r` rejects the mismatch and preserves data. Do not uninstall a
user's installation to resolve it without their approval. Use a clean emulator
for the release APK and a matching debug build for a previously debug-installed
physical phone.

## Implemented native changes

- Release signing, R8/resource shrinking and disabled release debugging.
- HTTPS only; file/content access, mixed content and automatic JavaScript popups
  disabled in WebView. Geolocation disabled; media playback requires a gesture.
- Cloud backup and device-transfer exclusions for local account/session data.
- IronSync vector launcher and splash branding, including monochrome launcher.
- Local reconnect fallback and a pending-sync notice for interrupted workouts.
- Fixed native Back listener cleanup, dialog dismissal, root-screen minimization
  and light/dark status-bar text. Web changes deployed in commit `eb657a0`.

## Verification boundary

The native release runner uses Android platform instrumentation, so it can test
the actual R8-optimized APK without retaining otherwise-unused AndroidX Test
dependencies in production. Debug tests still use AndroidJUnitRunner.

- Current signed 1.1.2 (4): three smoke checks pass on an isolated-data
  `IronSync_API_36` (Android 16) instance on 4 November 2026.
- Physical OnePlus CPH2619: three debug native checks passed on 24 October 2026;
  its existing data was retained. This is not a signed-release physical test.
- Native checks verify package/permissions, disabled cleartext/backup/debugging,
  bundled recovery and WebView settings before and after activity recreation.
- Previous web baseline: 61 unit/database tests, TypeScript and production build
  passed. Native authenticated UI results are tracked in the accompanying
  verification report; these smoke tests do not prove workout persistence.
- Release lint: zero errors; remaining warnings concern unused legacy resources
  and available toolchain updates. Gradle also reports deprecations for Gradle 10.
- The APK/AAB contain no `.so` libraries. There is no bundled native ELF alignment
  issue to repair; a dedicated 16 KB device run is still separate evidence.
  See [Android page-size guidance](https://developer.android.com/guide/practices/page-sizes).

## Before public Play distribution

1. Complete authenticated native workout/restart/offline/navigation testing and
   retain evidence; then use Play internal testing and review its pre-launch report.
2. Deploy and verify the implemented Profile → Delete my account path and public
   `/delete-account` resource. The server requires current-password confirmation,
   verified identity, request limits and session revocation. Local tests use
   isolated fixtures; no real user was deleted. Confirm live FK cascades match
   the repository and use a disposable staging account for the final deletion
   acceptance check. Verify that the advertised support inbox is monitored.
   [Google Play requires both paths for apps with account creation](https://support.google.com/googleplay/android-developer/answer/13327111).
3. Review privacy/retention text and complete Data safety, health/fitness, content
   rating, target audience and app-access declarations accurately. Provide a
   reviewer account and listing assets. Complete any account-specific testing
   and identity requirements shown by Play Console.
4. Resolve the production architecture decision: this build uses Capacitor's
   remote `server.url`; [Capacitor documents that setting for live reload, not
   production](https://capacitorjs.com/docs/config). A bundled mobile frontend
   talking to authenticated APIs is the intended production follow-up. The
   current build needs network access to open its training UI.
5. Back up the upload key, enroll in Play App Signing and upload the AAB to the
   intended test track. Check version-code availability in Play Console first.

No Play Console upload or public rollout has been performed by this task.
