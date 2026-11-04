# IronSync guided trainer — production rebuild plan

**Date:** 26 October 2026 · **Status:** implementation specification, not a completed rebuild.

**Latest implementation / user direction:** see [trainer implementation and workflow review](TRAINER-IMPLEMENTATION-2026-10-26.md). The user changed the visual direction to **black, red and white**, requested **static exercise images for now**, simpler question-by-question onboarding, and a broad body-part catalog. These decisions supersede the blue/motion-first portions of the original specification below. Automated tests and another full workout test were explicitly deferred after that instruction; the final build is a release candidate, not a verified public release.

This plan follows the supplied 7:47 Home Workout recording and the user's earlier requirements for gym training, nutrition, calendar history and a matching web experience. “Final polished product” is the intended deliverable; there is no shopping/product-finder feature.

The [video analysis](REFERENCE-VIDEO-ANALYSIS-2026-10-26.md) records observed screens, exact reference frames, current-code gaps and evidence limits. This plan supersedes the earlier public-app plan where the product experience differs. Existing Android security/signing work and user data remain useful.

## 1. Product contract

**A beginner should be able to open IronSync at the gym, know exactly what to do, see how to do it, record what they actually did, and resume safely after an interruption.**

The core journey is:

1. Sign in or create an account.
2. Choose goal, training preferences, body details and food preferences.
3. Receive an explained, editable personal plan.
4. Open today's session: warm-up, training, cooldown.
5. Learn a movement through exact reference images, muscle information and instructions.
6. Follow a full-screen coach: prepare → exercise/set → rest → next exercise.
7. Finish or save a partial session, give effort feedback and see an honest summary.
8. Review calendar/progress and receive the next appropriate workout.

Android is the primary product. The web app uses the same program, exercise content, session engine and account data. The latest visual direction uses white or black surfaces, strong headings, red primary actions, grayscale reference images, large controls and generous spacing. Motion assets are retained as development material but are not played in the current app.

### What “same as the video” means

Match the reference's onboarding rhythm, plan reveal, session list, detailed exercise sheet, preparation countdown, workout player, next-movement rest preview, pause/resume, effort feedback, weekly goal and discovery organization. Build original IronSync illustrations, character, clips and copy. Reference screenshots remain research material, not shipped assets.

Extend the experience for actual gym use: equipment filters, sets, logged weights/reps, previous-session values, substitutions and progression. Keep nutrition because the user requested it earlier; the video does not demonstrate a diet feature.

The first production product includes the complete training loop, practical nutrition, accurate history and working settings. Health Connect and richer challenge collections follow the stable training loop. Visible settings must work; an unimplemented integration must not appear as an enabled switch.

## 2. Screen specification

### Navigation

Use five bottom destinations: **Train · Explore · Food · Progress · Profile**.

- Train contains Today and the weekly plan; it replaces the separate Today/Plan navigation split.
- Explore combines exercise search, body focus, equipment, short sessions and structured programs.
- Food preserves the existing nutrition requirement.
- Progress contains calendar, session history and real performance trends.
- Profile contains preferences, units, voice/language, downloads, account and support.
- During an active guided workout, hide the bottom navigation and show the dedicated coach. Back opens the session-exit sheet, preserving progress.
- Existing `/dashboard/plan`, `/dashboard/calendar`, `/dashboard/workout` and public exercise links remain valid via route adapters/redirects.

### A. Account and preferences

Preserve login-first behavior. Use a short question per screen with a consistent progress indicator, Back, a sticky bottom Next button and optional Skip only where a valid default exists.

| Group | Fields and presentation | Required behavior |
|---|---|---|
| Goal | Lose weight, build muscle, get stronger, stay active; illustrated cards. | Explain that goals affect programming, not guaranteed outcomes. |
| Focus | Full body, upper body, lower body, core, selected muscle interests. | Focus is a preference inside balanced weekly coverage; no local-fat-loss promise. |
| Experience | Beginner/intermediate/advanced plus recent training frequency. | Optional ability question supports selection; push-ups alone never classify overall gym ability. |
| Location/equipment | Gym, home or mixed; actual available equipment. | Persist equipment profiles; exercise choices must respect them. |
| Body concerns | None, relevant areas and whether professional guidance is needed. | Keep current restriction gates. Do not claim to diagnose or rehabilitate an injury. |
| Schedule/activity | Available weekdays, session duration, activity level, first day of week. | Respect recovery and total time. Selecting seven active days does not mean seven hard lifting days. |
| Measurements | Age, height, weight, kg/lb and cm/ft-in, optional sex input for calorie estimation. | Ruler interaction plus accessible numeric input; unit changes preserve the same measurement. Gender/avatar does not determine training eligibility. |
| Food | Diet, meal frequency, allergies/exclusions, familiar food preferences. | Preserve existing exclusions and pause unsupported menus visibly. |
| Motivation | Optional reason and reminder preference. | Optional; no reminder permission request until reminders are enabled. |

Drafts survive back navigation, app closure and temporary network loss. Validation is inline and field-specific. Defaults are visible rather than silently invented. Existing accounts review only new preferences; they do not lose their old plan or records.

### B. Plan reveal

Show real preparation stages: checking inputs → matching exercises → balancing the week → preparing the plan. Use an indeterminate indicator unless actual measurable progress is available. Save first, then announce that the plan is ready.

The result card shows plan name, goal, level, equipment, training days, session duration and a short “Why this plan” explanation. Actions: **Start first workout**, **View week**, **Edit preferences**. Failure retains the draft and offers Retry. No fabricated body scan, AI confidence score or result forecast.

### C. Train home and weekly plan

Lead with a seven-day strip, today's session or recovery day, and one Start/Continue button. An unfinished session takes priority. Show the workout name, approximate duration and exercise count; below it, a compact next-session preview and food shortcut.

The weekly plan opens as a day list. Each day has warm-up, training and cooldown sections. Planned, completed, partial, skipped and rest states are distinguishable. Changing preferences creates a new program version and keeps historical prescriptions intact.

### D. Session overview and edit

Show an original training illustration, session title, duration estimate, exercise count and Start. Each exercise row has a real thumbnail, name, target and substitution control. Gym targets use `3 sets × 8–12 reps`; timed movements use `30 seconds`.

Support a focused edit mode: replace exercise, adjust planned reps/time, move within an appropriate phase and reset to the prescribed session. Substitution candidates match equipment, movement pattern, difficulty and restrictions. Reordering offers accessible Move up/down controls as well as drag handles. Edits affect the current session; “save to routine” is a separate intentional action.

### E. Exercise teaching sheet

The reference's detailed movement sheet becomes a reusable component in the plan, Explore and the player.

- **Demo:** original loop, pause/replay, slow speed and useful camera angles when available.
- **Muscles:** original body rendering with named primary/secondary muscles and a legend. Highlighting indicates muscle involvement, not measured activation intensity.
- **How to:** setup, execution, breathing, common mistakes and easier/harder options.
- Target editor, Replace, previous/next exercise and Close.
- Keep the name and Close control visible while the sheet scrolls. Android Back closes it before leaving the session.

The workout remains usable if media is missing: readable instructions and a cached poster remain available, with a clear retry action. No dead video or anatomy tabs.

### F. Full-screen coach — the first major experience milestone

The upper half contains the movement demo. The lower half contains the name, current exercise/set, target, progress and one large primary action.

**Timed exercise:** optional preparation countdown → working timer → end cue → rest. Pause, previous and skip remain available. Record timer-derived duration separately from manually logged work; the phone is not measuring the person's movement.

**Strength exercise:** demo → prescribed rep range and prior performance → weight/reps entry → **Complete set** → rest. A repeated animation never automatically logs repetitions. Suggest a starting load only when there is sufficient actual history; otherwise ask the user to record a manageable load.

**Rest:** show the next movement or next set, remaining time, +20 seconds, edit duration and Skip rest. Finishing rest prepares the next action; it never silently completes a set.

**Pause/exit:** Resume, restart current exercise, finish as partial, or save for later. Restarting an exercise does not erase already logged sets. Starting a separate session requires resolving the active session first. No ads or unrelated content interrupt the session.

**Feedback/summary:** record too easy/appropriate/too hard and an optional note. Show actual sets, reps, load volume where meaningful, working time, rest time, and skipped work. Completion and partial-session summaries have different language. Avoid a calorie-burn number unless a documented estimate is implemented and labelled as an estimate.

### G. Explore, Progress, Food and Profile

| Screen | Production requirements |
|---|---|
| Explore | Search across canonical exercise names/aliases and program titles. Filters: muscle, equipment, difficulty, duration and movement type. Clear filters, no-results state, accessible results and complete detail pages. Offer warm-up, strength, mobility and short-session collections. |
| Progress | Monthly calendar; completed/partial/skipped/planned/rest labels; session detail; weekly adherence, exercise history, weight/reps trends and optional body measurements. Derive metrics from saved records; keep planned targets out of actual results. |
| Food | Daily plan and weekly menu, familiar meals, exact ingredient state/quantity, source-backed macros, allergy-aware substitutions and manual food logging. Clearly separate suggested meals from meals actually eaten. |
| Profile | Preferences, units, timezone/week start, theme, voice speed/language, cues/haptics, download storage, sync status, export, support, sign-out and account deletion. Health Connect is optional and availability/permission-aware. |

## 3. Program and nutrition logic

Continue with a deterministic, versioned training engine. Explainable rules are preferable to unconstrained generated workouts for the initial release. A conversational model can later explain an approved plan; it must not invent exercises, medical advice or food values.

Inputs include goal, experience, equipment, available time, weekly schedule, relevant restrictions, training history and effort feedback. Selection considers movement coverage and recovery before cosmetic body-focus preferences. Templates support beginner full-body and suitable upper/lower schedules, with warm-up and cooldown content.

Progression is proposed from **completed comparable sessions**, not skipped work or elapsed timer time. Keep a recommendation reason such as “You completed the upper end of the target range twice.” Equipment increments and units must be explicit. “Too hard,” an interruption or a long break may hold/reduce the next target; it must not trigger automatic load escalation. Exact progression thresholds require documented review and versioned tests before publication.

[ACSM's 2026 guidance](https://acsm.org/resistance-training-guidelines-update-2026/) supports regular resistance training, major-muscle coverage and tailoring workload to goals and the person. It is background evidence, not validation of every app heuristic. Avoid representing a starter algorithm as a qualified trainer assessment.

Nutrition retains the current sourced per-100g approach. Expand the small catalog into practical meals only when each ingredient has a traceable record and preparation state. Distinguish database values, portion arithmetic and estimated personal calorie needs. Cooking yield, oil, substitutions and allergens must be included. USDA distinguishes analytical, compiled and label-derived food records; “100% exact for every person/meal” is not a defensible promise. See [FoodData Central documentation](https://fdc.nal.usda.gov/data-documentation/).

The release gate is coverage of the advertised diet/equipment combinations, not an impressive exercise or food count. If a preference combination cannot be supported, explain that and keep logging available.

## 4. Original exercise media made with code

**Local feasibility verified:** Blender **5.2.2 LTS** and FFmpeg are installed on this computer. No paid generation service is required for the planned deterministic rendering pipeline. This turn has not generated a new exercise model or clip.

### Pipeline

1. Author an original, neutral stylized human model with a consistent body rig, clothing and proportions. Create simple original gym props such as dumbbells, bench, rack and cable equipment.
2. Maintain one motion specification per exercise: rig bones, constrained poses, phase timings, camera views, equipment contact points, text cues, named muscles and review status.
3. Use Blender Python scripts to set poses/keyframes, constraints, cameras, lighting and render settings. Keep model sources, scripts and motion specifications versioned. Blender exposes [keyframe insertion through its Python API](https://docs.blender.org/api/dev/bpy.types.bpy_struct.html).
4. Render short seamless demo loops and still posters. Deliver compressed MP4 for reliable playback, optional WebM for the web, and small thumbnails. Do not play a live 3D scene for every thumbnail.
5. Produce muscle-highlight views from the same approved body model and mappings. Labels remain text outside the animation.
6. Add captioned coaching cues and device TTS for exercise names/countdown where supported. Provide mute and text fallback; the reference has no audio track, so its precise spoken script cannot be copied or verified.
7. Associate every asset with exercise ID, version, checksum, dimensions, duration, license/source and review status. Preload the next movement; download the selected plan for offline use.

### Quality gates

Start with three technical pilots: **arm circles** (simple timed warm-up), **bodyweight squat** (whole-body movement) and **dumbbell curl** (loaded repetitions). These are production-development samples until reviewed, not certified instruction.

Check movement silhouette, joint continuity, foot contact, equipment alignment, loop seams, camera visibility, body/prop intersections and normal/slow playback. Assess actual movement technique separately with qualified exercise review. A rendered clip that looks smooth is not sufficient evidence of correct form.

First content milestone: approved media for every exercise the starter engine can prescribe. The existing 18 movements are the initial coverage baseline; new warm-ups/cooldowns and substitutions require additional entries. No program may prescribe an unpublished movement. Retain verified photo/text fallback while an animation is under review.

**Performance budgets to validate:** one short loop should normally be under 2 MB at the selected delivery resolution; a selected workout's download should target under 25 MB. These are proposed budgets, not measured results. Use poster-first rendering, lazy loading, reduced-motion support and one active decoder per player.

## 5. Application architecture

### Decision: package the training client

Keep the current Next.js backend/public web routes and Supabase account/data foundation. Extract portable React trainer screens and TypeScript program/session logic into shared modules. Package a small client build for Capacitor Android; render the same screens on the web through routing/platform adapters.

The present `server.url` opens the hosted website and therefore cannot guarantee an offline cold start. [Capacitor documents that option for live reload rather than production](https://capacitorjs.com/docs/config). Simply deleting the URL will not work: the current local `mobile-shell` is a fallback page, and Next.js server routes/auth must be separated from the packaged client.

Proposed module boundaries:

```text
lib/trainer/                 state machine, timing, rules, schema adapters
components/trainer/          shared onboarding, plan, guide and coach UI
lib/platform/                routing, storage, media, speech, lifecycle adapters
mobile/                      packaged client entry/build and native configuration
app/api/mobile/v1/           validated authenticated mobile API contract
content/exercises/           canonical reviewed catalog and media manifests
tools/exercise-media/        Blender model, motion specs and rendering scripts
```

These are planned paths, not directories already implemented.

### Authentication and storage

- Keep existing web cookie authentication and its CSRF protections.
- The packaged client needs an explicit native auth adapter and validated API contract; existing same-origin cookie requests cannot be assumed to work from the local app origin.
- Validate mobile access tokens server-side and derive ownership from the verified user. Do not trust a request-supplied user ID or authorization claims in editable user metadata.
- Store native refresh credentials using Android Keystore-backed protected storage; no secret/service key in the APK. Specify the implementation and test sign-in, refresh, sign-out and recovery before selecting it as production-ready.
- Restrict browser origins/methods for any new cross-origin API. Preserve authorization and row ownership for every request; CORS is not authentication.
- Persist the workout journal locally before acknowledging the action. Native durable storage and browser IndexedDB implement the same storage contract. Scope everything by account and preserve pending work during sign-out/account switching.
- Queue idempotent mutations with bounded retries and visible sync status. Preserve the existing revision/conflict behavior instead of replacing it with last-write-wins.

The Supabase integration continues to use owner-scoped RLS with explicit grants/policies. No database migration is applied by this planning task. Review current docs and the project's migration history before implementation; do not replay the historical schema wholesale.

### Upgrade and data migration

Existing accounts, plans and workout IDs must survive the redesign. Introduce a versioned v2 schema with a v1 reader/adapter. Keep original snapshots until migration has been verified. Additive server changes go live before a client that depends on them; the API supports the prior client during the rollout window.

**Important native migration:** changing from the remote website origin to a bundled local origin also changes access to origin-scoped browser storage. Cloud restore alone can lose an unsynced legacy draft. Build and test a trusted, account-checked migration bridge/journal export before switching origins. Test users who skip an intermediate release, upgrade offline, have an expired token, and have pending or conflicting edits. No destructive local-storage clear or uninstall is an acceptable migration strategy.

### Session state machine

```text
overview → preparing → working → rest → preparing/working → summary
                         ↕       ↕
                       paused / saved-for-later
```

Persist session ID, schema version, program/exercise version, current phase, exercise index, set index, completed/skipped work, paused remainder, rest deadline, active intervals, mutation ID, expected revision and last local write. Store outcome separately from temporary player phase.

Use deadline/monotonic-clock timing while running, not an assumption that JavaScript intervals run every second. Save on each transition and lifecycle event. On process restoration, resume in a paused/recoverable state; never infer that the person completed exercises while the app was closed. A rest deadline may elapse in the background, but it must not advance through multiple exercises.

Track active, rest and paused time separately. The current `workoutTotals()` uses start-to-now wall time; fix that before displaying active workout minutes in the new coach. A session left overnight must retain its work without accumulating a night of exercise time.

### Data additions

| Entity | New data / purpose | Preservation rule |
|---|---|---|
| Exercise catalog | Canonical ID, aliases, patterns, equipment, difficulty, measurement type, phases, muscle mappings, cues, assets and publication review. | Map existing public-guide and training IDs; never rename a historical exercise by accident. |
| Program version | Template/rules version, preference snapshot, week/day/phase structure, rationale and progression proposals. | Historical plans remain immutable. |
| Session v2 | Stable IDs, active intervals, player state, completed/partial outcome, actual set values, timer-derived duration and skipped work. | Read old sessions without inventing missing measurements. |
| Mutation journal | Account/session/action IDs, expected revision, payload version and delivery state. | Duplicate retries do not double-count a set or workout. |
| Feedback | Session/exercise ID, effort, optional reason and timestamp. | Feedback is input to a later proposal; it does not rewrite completed work. |
| Measurements / meals | Dated body entries and separately logged food quantities. | Suggested values never become actual results automatically. |
| Media manifest | Asset version/hash, review/license, local path and download state. | Incomplete downloads cannot replace a good cached asset. |

## 6. Step-by-step implementation roadmap

Work proceeds by demonstrable outcomes. Dates should be estimated after the first packaged-client and animation pilots; this document does not promise a whole production rewrite in one session.

| Order | Work package | Concrete output | Acceptance / exit criterion |
|---|---|---|---|
| 0 — completed | Reference and code analysis | Recording evidence, gap map, this specification. | Observed features are separated from assumptions and prior requirements. |
| 1 | Baseline and compatibility | Preserve pending Android work, create a bounded implementation branch, record current tests/artifacts, schema-v2 compatibility fixtures and route map. | Existing users/plans/workouts still load; no signing key regeneration or destructive migration. |
| 2 | Trainer engine + original media pilots | Pure session reducer/timing module; three short motion pilots; demo player with real controls. | Prepare, timed work, logged set, rest, pause and restore tested; every button changes real state. |
| 3 | Packaged client and native persistence | Bundled Android entry, shared screen adapters, native auth, durable storage, media downloads and legacy draft migration. | A previously authenticated user cold-starts a downloaded workout offline, logs work, restarts and syncs exactly once. |
| 4 | Visual onboarding and Train/Explore | Reference-style screens, unit-aware inputs, plan reveal, weekly overview, catalog filters, complete movement sheet. | New user reaches a valid personal plan; Back/refresh/relaunch preserve draft; invalid combinations have useful errors. |
| 5 | Full guided training vertical slice | Warm-up → strength sets → rest → cooldown → feedback/summary; replace/edit; previous performance; voice/text cues. | Complete a real synthetic-account session on Android and web; resume at the exact set; partial work stays partial. |
| 6 | Content and adaptive programs | Reviewed animations for all prescribed exercises, muscle views, safe substitutions, progression rules and concise explanations. | 100% coverage of the advertised starter combinations; no missing media or unreviewed prescribed exercise. |
| 7 | Progress and practical Food | Calendar/history, meaningful trends, body entries, expanded source-backed menus, food substitutions/logging. | Counts agree with saved records; timezone changes and new plans preserve history; macro arithmetic and exclusions pass. |
| 8 | Working settings and reference parity | Language/TTS, rest defaults, downloaded media, reminders, Health Connect where supported; polish all empty/error/loading states. | Preferences visibly affect behavior; unavailable platform features are clearly handled; denial never blocks training. |
| 9 | Production hardening and release | Account export/deletion, telemetry/support, migration rehearsal, device matrix, signed APK/AAB and release evidence. | All release criteria below pass; internal Play testing and store declarations reviewed before a public rollout. |

**First user-visible milestone:** a complete working guided session using original motion demos, saved weights/reps, preparation/rest timers and exact resume. This validates the part missing from the current app before scaling content or polishing promotional cards.

### Initial engineering backlog

| ID | Priority | Implementable task |
|---|---|---|
| TR-01 | P0 | Version the session schema and preserve v1 reads; add active-time accounting. |
| TR-02 | P0 | Build and test the session state machine, including double taps and background restoration. |
| TR-03 | P0 | Define local journal/storage and transport adapters; carry forward mutation/revision conflict handling. |
| TR-04 | P0 | Audit/implement remote-origin draft migration into the packaged client. |
| TR-05 | P0 | Implement native auth/API boundary and complete offline/reconnect vertical test. |
| TR-06 | P0 | Create three original media pilots with source scripts and inspect motion. |
| TR-07 | P0 | Build full-screen coach, timed/strength variants, rest and safe exit sheet. |
| TR-08 | P0 | Complete one session from overview through summary and calendar using live synthetic data. |
| TR-09 | P1 | Rebuild onboarding and plan reveal with units, recovery and real loading states. |
| TR-10 | P1 | Unify exercise IDs, public guides, prescribed movements and search/filter metadata. |
| TR-11 | P1 | Add phase-aware overview, substitutions and accessible reordering. |
| TR-12 | P1 | Add movement sheet demo/muscle/instructions, reduced motion and offline media states. |
| TR-13 | P1 | Implement effort-driven, reviewed progression proposals and previous-performance display. |
| TR-14 | P1 | Build calendar/history/trends from actual completed or partial records. |
| TR-15 | P1 | Expand verified food coverage and distinguish suggested/eaten meals. |
| TR-16 | P1 | Add functioning profile/settings, export and deletion with session/access cleanup. |
| TR-17 | P1 | Finish trainer media coverage and catalog review before publishing the associated routines. |
| TR-18 | P2 | Add Health Connect/reminders and challenge collections after stable session behavior. |
| TR-19 | P0 release | Run the acceptance matrix, migration rehearsal and internal distribution checks. |

P0 = core correctness or release dependency; P1 = required polished product feature; P2 = later integration/content expansion. P2 does not justify displaying fake controls in the first build.

## 7. Verification and definition of done

### Functional and data tests

- A fresh synthetic account completes sign-up/sign-in, preferences and plan creation; existing accounts preserve history.
- Each relevant goal/equipment/schedule combination generates only eligible published movements. Unsupported restrictions fail clearly.
- Unit switches preserve quantities, and historical kg/lb sessions are not compared without conversion rules.
- Timers, pause, skip, previous, restart, finish and repeated taps produce valid, idempotent state transitions.
- Decimal weights and reps/time restore after refresh, app force-stop, OS process death, network outage and upgrade.
- A lost save response replays safely; a second device causes an explicit conflict rather than silent data loss.
- Expired auth preserves the local draft and syncs after normal reauthentication. Another account cannot read it.
- Partial/abandoned work does not masquerade as a completed prescribed workout; calorie and effort estimates are labelled.
- Overnight pauses do not inflate active minutes. Midnight, timezone changes and daylight-saving boundaries do not duplicate calendar records.
- Nutrition ingredient states, portions, exclusions and arithmetic are checked against stored source records.
- Account deletion/export covers the new tables and local account data; support/recovery errors have actionable messages.

### Mobile and visual tests

- Android Studio emulator runs at narrow and typical phone sizes; include relevant older Android/WebView coverage and API 36. Physical-device coverage remains a separate required run.
- Inspect real signed-release behavior, not just the debug APK. Cover cold start, rotation/recreation, keyboard, large font, status/navigation insets, back gestures, low connectivity and permission denial.
- Compare corresponding screenshots against the selected reference at matching states. Check hierarchy, spacing, content density, control positions and movement framing; use original branding/assets.
- TalkBack and keyboard tests cover onboarding, dialogs, player and summaries. Text equivalents remain available for audio and motion; touch controls target at least 48 dp.
- Pause timers do not keep speaking. Backgrounding and incoming audio do not create duplicate cues. Reduced motion stops decorative movement without hiding instructions.
- Media download interruption is recoverable; missing/corrupt content shows a poster/text fallback. Verify downloaded-session offline startup on the actual release binary.
- Proposed performance targets: visible local training shell within 2 seconds on the selected test device; responsive set entry with immediate durable feedback; smooth playback without multiple concurrent decoders. Record measurements rather than declaring targets passed from code inspection.

### Release acceptance

The build is ready for internal distribution only when the complete synthetic-user journey passes on the signed binary, data/security checks pass, source revisions and media manifests are recorded, release lint/build/signature/bundle validation pass, and an upgrade preserves pending work.

Before public Play release, complete account-deletion paths, support readiness, privacy/Data safety/health-app declarations, reviewer access, store assets, backup of the existing upload key and account-specific Play testing requirements. See the existing [Android release runbook](ANDROID-RELEASE.md); the prior APK is not proof that this new trainer experience is implemented.

## 8. Decisions and remaining uncertainty

Settled: Android first; matching web experience; reference-style guided training; original code-generated media; existing accounts/data retained; nutrition retained; no shopping feature; minimal focused app.

Working defaults: blue reference visual direction with IronSync branding; five tabs because Food is part of the user's product; captions plus English/Hindi-ready text and optional device voice; no interruption ads; adult general-fitness scope; publish only reviewed starter content.

Not established by the recording: voice wording/quality, full Report UI, diet workflow, actual adaptive algorithm, offline/cloud durability, health-sync behavior, pricing entitlement logic or any medical accuracy claim. Implement those from the explicit product requirements and verification criteria rather than pretending the video proves them.

No production app code, database schema, generated exercise assets or new release binary was changed by this analysis/specification work. The immediate development entry point is **TR-01 through TR-08: the durable guided-workout vertical slice**.
