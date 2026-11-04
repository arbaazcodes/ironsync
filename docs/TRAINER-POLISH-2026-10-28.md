# Trainer polish and sound — 2026-10-28

Implemented in the existing Next.js/Capacitor app. No production deployment, account credentials, signing material or database policies were changed.

## User-facing changes

Home now leads with the actual next/current workout and one Start/Continue action. Explore uses body-part cards plus the 870-exercise search/filter library. Food, Progress, Profile and shared navigation use the same black/red/white design. Static exercise photos reserve their dimensions and keep both positions mounted. Onboarding starts with goal, focus, equipment and experience before schedule, measurements, optional calorie estimate, activity, food, restrictions and review. Existing draft step IDs remain compatible.

Workout Sound and Profile now offer countdown cues, optional focus music and a 0–40% music-volume control (default 15%). Music is off by default; cues are on. Music starts only after a workout interaction, stops on pause/leave/hidden page and ducks under cues. Preferences stay on the device. The 104 BPM instrumental is synthesized from original notes and percussion locally; there are no sampled tracks, external audio requests or credentials.

The AudioContext is created/resumed on user interaction in accordance with [MDN Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) and [Chrome's autoplay policy](https://developer.chrome.com/blog/autoplay). Browsers may suspend audio; the workout continues if sound is unavailable.

## Reliability fixes

- Older workout refreshes no longer overwrite edits completed while the request was in flight; history keeps the highest revision.
- Plan loading and saves invalidate stale responses; calendar month requests cancel and time out. Refreshing the same loaded month retains the calendar grid.
- Missing cloud-copy recovery now has an explicit Restore device copy action in both guided and manual loggers. It saves a backup and a separate ID; concurrent server writes still enforce the existing conflict rules.
- Theme bootstrap runs before paint and supports unavailable storage. Native color scheme follows theme changes.
- Library filters, selected view, category view and custom-session drafts restore without showing editable default values first. Filters and exercise selection survive returning from details.
- Rest uses a contained dark panel; sync indicators no longer switch on each timed checkpoint. Image position changes preserve geometry.
- Corrected nutrition-card contrast, tablet header wrapping and hero focal point during visual review.

## Verification

77 Vitest tests in 9 files passed on the current changes, including new stale-refresh, missing-cloud recovery and audio tests. Consumer API integration against the isolated local fixture passed (auth isolation, validation, same-origin checks, concurrent save, skip/undo and history bounds).

Completed mobile onboarding with synthetic account data. Recovered a retained workout, logged 12 bodyweight-squat reps, paused and refreshed: 2/10 sets and enabled music preference remained. Saved the partial session with feedback and observed it in the calendar. Search/filter/detail/back preserved Arms + Dumbbells + curl and the selected exercise. Checked Food, Profile and light/dark theme; reviewed 320, 390, 768 and 1280px widths. Captured browser diagnostics returned no warnings/errors at the final review.

Production build succeeded with TypeScript/lint checks and 78 generated static pages. The computer was short of memory, so commands ran sequentially with bounded Node heaps and one build worker (CIRCLE_NODE_TOTAL=2 for this command only). No machine-wide memory setting or permanent worker override was added. Existing font/legacy img warnings are recorded in `docs/evidence/trainer-polish-2026-10-28/production-build.log`.

Visual review and exact evidence: `design-qa.md`. Preview: `docs/evidence/trainer-polish-2026-10-28/redesign-preview.png`.

## Remaining release checks

The localhost preview uses an isolated, in-memory test backend; its data is synthetic and ephemeral. `.env.local` and production service configuration remain unchanged. Tests prove the covered workflows, not absence of all bugs.

Actual Android speaker/Bluetooth balance, audio interruption handling across device versions, live Supabase smoke tests, professional catalog review and Play-ready signed packaging have not been repeated in this pass. These remain in the release plan. No new APK/AAB or live deployment is represented by this work.
