# IronSync release review — 4 November 2026

## Result

The current app has been hardened and reviewed as a release candidate. It is not yet a verified public-production or Play Store release. The deployed website still runs an older version, production Gemini is disabled, and the support mailbox has no published MX record. Those are concrete release blockers, not covered by local test success.

## Workflow review

Tests used an isolated Supabase-compatible PGlite database with the repository migrations. Only synthetic athlete@example.test and other@example.test accounts were modified. The live Supabase user records were not changed.

| Step | Workflow | Health and evidence |
| --- | --- | --- |
| 1 | Sign-in and onboarding | Passed at mobile width: sign in, 11 visible steps, optional skip, required body details, plan creation and ready screen. |
| 2 | Workout | Passed: deferred Start workout, warmup timer, sound controls, 20-second warmup and 10 squat reps at 0 kg. Refresh restored both sets. Independent authenticated API read matched exact values. |
| 3 | Finish and calendar | Passed: early finish records a partial session (2/12 sets), calendar displays Partial rather than a completed full workout. |
| 4 | Exercise discovery | Passed: body-part category, guided routines, deferred exercise library, combined chest/bodyweight/beginner/search filters, detail page and reference-position switching. |
| 5 | Food | Passed: monthly dates, five training-day meal slots, breakfast substitution to 200 g potatoes, totals updated and edit survived refresh. Header action repositioned for narrow screens. |
| 6 | Trainer chat | Passed locally with actual Gemini provider: Hindi/Hinglish response and restored conversation after refresh. Plan sharing remained off. |
| 7 | Account controls | Passed non-destructive UI review: Profile → Delete account, ownership/password/DELETE confirmation and password-reset deep link. Local API/database tests verify deletion and account isolation. No live account was deleted. |
| 8 | Responsive and theme | Reviewed 320 px, 390 px and 1280 px layouts, light/dark themes; no horizontal document overflow in measured narrow views. Final observed browser error log was empty. Screen-reader and physical-device accessibility certification were not performed. |

Screenshots: `artifacts/release-review-2026-11-04/` (ignored local evidence). The 320 px Food header originally broke into four lines beside Preferences; shared page headings now put actions below the title on small screens. Final compact dark view was inspected after the change.

## Fixes

- Food no longer loads the exercise-generation catalog to sum nutrition; Train and Explore default views no longer eagerly import the full exercise library. Catalog loading starts when needed, with duplicate-click/unmount protection.
- Category summaries are prepared on the server; search reuses indexed text, results avoid mass prefetch, and compact exercise cards load one lazy image.
- Monthly food navigation computes the selected menu, not all complete daily menus on every edit.
- Program history reads lightweight paged metadata, then only the latest revision of each distinct plan. Historical training schedules remain available. Unchanged meal saves do not create another revision.
- Program/calendar/food writes use authenticated user quotas; concurrent/stale updates and cross-tab refreshes are handled.
- Trainer chat bounds UTF-8 payloads, restores interrupted questions, prevents duplicate sends, and rejects oversized/truncated provider responses.
- Music volume changes cancel stale cue-restoration automation. Countdown cues cannot overwrite the user's new volume.
- Password-reset duplicate submissions are guarded. Reset links can be opened directly, including while already signed in.
- Account deletion requires same-origin JSON, validated identity, current password, rate limits and MFA assurance where applicable. Session revocation precedes deletion; ambiguous legacy profile ownership blocks deletion. Device cleanup is account-scoped.
- Removed the globally downloaded Material Symbols font; the remaining legacy tab bar uses local bundled icon components.
- Release script preserves old output folders, excludes development server URLs and bounds Gradle workers. Native candidate version: 1.1.2 (4).
- Git ignore rules now cover generated review evidence and environment backups while preserving checked-in templates.

## Video generation and quality gate

Exactly one additional Veo 3.1 Fast video was generated through the user's Google Flow account for the authorized 20 credits. No other generations were started.

- Result: retained in the signed-in Google Flow project and local ignored review metadata.
- Original: `Trainer_performing_bodyweight_squat_c69b5f09.mp4` in the local Downloads folder (720 × 1280, approximately 8 seconds).
- Review copy: `public/trainer/demos/bodyweight-squat-sample-v2.mp4` (648 × 648, silent, fast-start MP4). Bottom margin was cropped and the remaining portrait was fitted inside the square to preserve the trainer; this is not the requested clean square composition.
- Observed defect: duplicate background trainer, inconsistent movement and an extra pulse. The result failed the movement review. It remains a labelled sample on `/exercise-demo-preview`, not an instructional video in the exercise library.
- The first sample is retained for comparison. All other exercises retain their exact reference images.
- Movement prompt used controlled full-range technique cues checked against ACE: https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/ . Prompt instructions are not proof that an AI video performs them correctly.

## Release gates still open

1. Publish reviewed web code through the existing GitHub-to-Vercel project, configure production server-only Gemini variables, and verify live authenticated saving. Vercel CLI is logged out and the checkout has no `.vercel` linkage; no token was available. No temporary unrelated deployment was created.
2. Verify Gemini key ownership, quota/billing and account policy. The pre-existing key works locally; ownership under the requested Google account is not established.
3. Configure and monitor the advertised support inbox. `support@ironsync.online` is present in existing product/legal copy, but domain MX lookup returned ENODATA. No test email was sent.
4. Verify production database cascades against the repository and use a disposable staging account for final deletion acceptance. Unit/database tests do not prove absence of live schema drift.
5. Android currently loads the remote HTTPS web app. A new APK does not deploy the local Next.js changes. Bundled-mobile architecture/offline scope and authenticated native keyboard/lifecycle checks remain release work.
6. Check version code availability, app access, data safety/health declarations, listing assets and Play pre-launch results in the actual Console before public distribution. No Play upload is claimed.
7. Review exercise catalog classifications/instructions and recipe videos for public use. Imported source data is traceable, but 870 exercises have not been individually certified by a qualified trainer. Some recipe links are honestly labelled YouTube searches.

## Validation

- Full test run: 115 tests across 15 files passed.
- Production dependency audit: zero reported vulnerabilities (`npm audit --omit=dev`). This is not a guarantee against undisclosed vulnerabilities.
- TypeScript passed in the agent validation runs.
- Optimized web build and signed native artifact results are appended below when complete.

### Final web build and performance evidence

- Optimized Next.js build passed, including type/lint phase and 80 generated static pages. Build log: `scratch/release-2026-11-04-build.log`.
- Remaining lint warnings concern image optimization in legacy screens; the new coach effect-dependency warning was corrected before the final build.
- Production build used canonical `NEXT_PUBLIC_SITE_URL=https://www.ironsync.online`, not the local development origin.
- The 1,099,551-byte exercise catalog chunk (177,040 bytes gzip) is absent from initial Train, Food, Explore and category route manifests. It remains in Workout where movement details are required.
- Estimated initial JavaScript including shared layouts: Train 254,600 bytes gzip; Food 252,474; Explore 250,020; category 249,735; Workout 441,890. These are build-artifact estimates, not measured mobile network timings. No comparable before-change baseline exists, so no speed percentage is claimed.
- Starting `next start` on local port 3100 for final optimized-browser verification was rejected by automatic approval review with “blocked by policy”; no detailed reason was supplied. The generated production output is intact, but an optimized-server browser run is not claimed. Development UI workflow evidence above was collected before stopping its isolated server.
- Temporary browser viewport was reset, the fixture was stopped, and the Flow result tab was retained for review.
- Client bundle secret scan: 130 JavaScript/JSON/map files checked; no occurrences of the configured server-only Gemini key, Supabase service-role key or member-session secret.

### Signed Android result

- Version 1.1.2, code 4, package `com.ironsync.app`.
- Signed APK and AAB: `build/android-release-20261104-105720-320/`.
- Gradle release build/lint passed; APK/AAB signatures and bundletool validation passed.
- Three native release smoke tests passed on a clean isolated Android 16 / API36 emulator: release security/manifest, bundled recovery route and hardened WebView before/after activity recreation. Existing AVD account data was preserved. This does not substitute for authenticated on-device workout tests.
- No native `.so` libraries are bundled. This is not a dedicated 16 KB device certification.
- APK SHA-256: `b3d53f26b14deda6f35aedc24a7e0d003ce44932598b4c8d3ebb4965afc9f881`.
- AAB SHA-256: `9b4314a6ffc6ac83ad124eee34df6e8aab7bfdd644d65709d2e0e162df67f612`.
- The APK loads the current production website; local UI updates require web deployment to appear in this release shell. The user chose signed builds and report only for this turn, so production deployment remains deferred.

### Git handoff

The user additionally requested a Git commit and push. Current app changes, source assets and review documentation are included on `codex/guided-trainer`. Local Android Studio workspace settings, credentials, signed binaries and review screenshots remain outside this commit. The final chat response records the actual commit and remote branch after a successful push.
