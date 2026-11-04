# IronSync trainer implementation and workflow review

Date: 26 October 2026. Branch: `codex/guided-trainer`.

The trainer experience is implemented in the existing Next.js / Supabase / Capacitor project. The latest user direction is **black, red and white; static exercise images; easier onboarding; multiple exercises and workouts per body part**. No shopping feature was added.

This is a production-build candidate. It has not been deployed to the live domain or published to Google Play in this development session. The new design and catalog must not be described as having passed the earlier workout tests: the user expressly asked to stop further tests after the initial guided-player work.

## What is implemented

- A consistent light/dark black, red and white consumer theme, grayscale exercise imagery, large touch controls and five destinations: Train, Explore, Food, Progress, Profile.
- Eleven focused onboarding steps: calorie-estimate option → body focus → goal → experience → restrictions → everyday activity → equipment → schedule → measurements → food/exclusions → editable review. Back, progress, sticky Continue and temporary account-scoped drafts are included. This replaces the earlier five dense forms.
- The focus preference is saved with the existing program JSON. Old profiles remain valid. The planner preserves main movement patterns while adding compatible focus-area variety; it does not turn a beginner's week into repeated isolated-muscle sessions.
- Train home includes the actual weekly calendar, active-session continuation, personal plan and body-part discovery. The Android `/mobile` entry redirects to this same application.
- **870 movements:** 868 complete public-domain source records plus two original preparation/recovery entries. There are **1,736 locally hosted source JPEGs**. Existing movement IDs and original curated instructions remain stable.
- **Eight main workout categories:** Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Full body. **18 optional ready workouts** offer home, dumbbell and gym choices. The full library additionally exposes the source's other groups such as Neck and the original Recovery entry.
- Search combines exercise names and primary muscles. Filters cover body part, specific muscle, equipment and experience. Results render 24 at a time with Show more, reset and empty-state controls.
- Every catalog exercise has a detail page with exact static positions, steps, primary/supporting muscles, equipment and provenance. The public web library uses the same catalog; no account is needed to browse.
- Select up to 12 exercises into a workout, or choose a ready routine. Review/edit title, sets, repetition or duration targets, rest, order and removals. Selection and setup drafts survive navigation in the same browser session. Equipment outside the saved setup is identified.
- All these entry points use the same guided player: overview → preparation → actual set → rest → next movement → effort feedback → full/partial summary → calendar. Timers never silently claim completed repetitions.
- Actual reps, seconds and loads save using the existing device journal and cloud revision/mutation protocol. Imported running snapshots pause until the current device explicitly resumes, avoiding competing timers across devices.
- A workout with no completed sets can be replaced from the setup screen. Entered but unconfirmed values are copied to a device recovery backup before replacement. Workouts containing logged sets must be finished or saved as partial first.
- Existing nutrition menus, restrictions, food sources and calendar history stay connected. Saved food portions are estimates/suggestions, not a fabricated intake log.
- Account initialization offers a reload/recovery screen after 15 seconds. Plan loading has a 12-second request timeout and an explicit retry message. These recovery paths preserve saved device workouts.

## Workflow and navigation review

```mermaid
flowchart TD
  A[Sign in / sign up] --> B[Focused onboarding]
  B --> C[Personal plan ready]
  C --> D[Train home]
  D --> E[Today's workout]
  D --> F[Explore body parts]
  F --> G[Ready routine]
  F --> H[Search and filter exercises]
  H --> I[Image and instruction guide]
  H --> J[Select multiple exercises]
  I --> K[Review sets, targets and rest]
  J --> K
  G --> K
  E --> L[Guided session]
  K --> L
  L --> M[Pause / resume / rest]
  M --> L
  L --> N[Full or partial summary]
  N --> O[Saved calendar and progress]
  D --> P[Food plan]
  D --> Q[Profile and preferences]
```

Read-only screen/navigation review used the local app and existing synthetic account. No additional workout was completed and no new automated test suite was run after the user's instruction. Saved screenshots are local, ignored evidence at `docs/evidence/trainer-redesign-2026-10-26/`.

| Step | Review outcome | Evidence |
| --- | --- | --- |
| 1. Existing entry and onboarding | The previous library was small and the setup grouped too many choices; the new design uses focused screens. | `01-before-home.png`, `02-before-onboarding.png` |
| 2. Onboarding | Goal, focus, restrictions, setup, schedule, details and food lead to an editable summary; sticky action remains visible. Existing choices were reviewed without resubmitting a new program. | `03-onboarding-start.png` through `06-onboarding-review.png` |
| 3. Train home | Weekly history and active-session continuation are visible; the red/black/white theme is applied. | `07-home.png` |
| 4. Body-part discovery | Eight categories lead to multiple applicable workout alternatives. | `08-categories.png`, `09-chest-workouts.png` |
| 5. Session setup | Editable sets, reps and rest lead to the shared player. An existing active workout is clearly retained. | `10-workout-builder.png` |
| 6. Exercise detail | Matching static positions, instructions, muscles, equipment and setup action are visible. | `11-static-exercise-guide.png` |
| 7. Food | Existing personalized menu, preparation state and energy estimate remain visible in the new theme. | `12-food.png` |
| 8. Progress | Earlier saved full and partial sessions appear in the calendar; past days are not automatically called skipped. | `13-progress.png` |

Code review also addressed selected-tab state on nested routes, preserving a requested workout across sign-in/onboarding redirects, consistent session-duration estimates, form bounds, empty/unknown selections, safe replacement of unstarted sessions, and bounded account/plan loading. These changes are not claimed as post-redesign regression-test passes.

## Content provenance and limits

Source: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), pinned commit `f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5`, distributed under the Unlicense. The importer uses exact movement image paths and checks JPEG signatures, complete instructions/images, unique IDs and valid ready-routine references. Images are copied without modifying the files; grayscale is a presentation style.

Eight source entries are excluded because instructions or exact images are missing: Iron Cross, Kettlebell Halo, Kettlebell Halo With Overhead Extension, Kettlebell Overhead Triceps Extension, One-Arm Kettlebell Swings, Push Press, Side Bridge and Side Jackknife. They are recorded in `public/training/catalog-provenance.json`. "870" means the implemented complete catalog, not every possible exercise in the world.

Equipment and muscle group mappings are app classifications. Missing source equipment is treated as special equipment, with a documented bodyweight-lunge exception. Bench requirements are inferred when named in the source setup. Review all equipment classifications and instructional content with a qualified trainer before broadly promoting the catalog as trainer-approved. A public-domain license is not a clinical or technique certification.

Four original procedural motion drafts and their Blender source remain in the repository for future work. The current app does not play them. Static posters are used for the two original preparation/recovery entries, and exact source photos are used for the other movements. The reference app's frames, logos and ads are not shipped.

## Verification boundary

Before the latest no-more-tests instruction, the initial guided-player implementation had:

- 71 unit tests passing across eight files, including clock ownership, duplicate completion, paused recovery, skipped sets, partial outcomes and device-draft recovery.
- A passing local consumer API scenario covering authorization isolation, validation, request-origin handling, program revisions, day overrides and bounded history.
- Browser and Android API 36 emulator checks of set recording, pause/Back, force-stop/reopen, rest controls and saved history. A synthetic 10-set session was completed and reloaded.
- A successful Android development APK build/install using Android Studio's JBR and the installed Android SDK.

Those results cover the earlier guided-player revision. The later catalog, onboarding, builder, static-image and theme changes received source/workflow review and production compilation only. Authentication emails, production cloud saving, release signing, phone/device matrix, offline cold launch and live regression were not rerun. Existing old Play release files are not a release of this new web interface.

## Build and local review

Production compilation: **`npm run build` passed**, including TypeScript checking and route generation. Two unescaped JSX apostrophes were corrected after the first compilation attempt. The build reports existing image/font lint warnings in legacy components; there are no remaining blocking build errors. No unit/e2e suites were run after the user's instruction. Full log: `docs/evidence/trainer-redesign-2026-10-26/production-build.log`.

First-load JavaScript reported by Next.js is approximately 414 kB for Train, 400 kB for Explore and 220 kB for onboarding. The complete exercise dataset is locally bundled; image results are lazy loaded and paginated. Splitting detailed catalog instructions from the search index is a remaining performance improvement for low-bandwidth devices.

Development and production use separate `.next-dev` and `.next` output folders, preventing production compilation from replacing the running preview's chunks. A local preview stalled during the server/build transition; opening a fresh tab and refreshing restored the dashboard in both the desktop and original mobile preview, with the existing one-set workout intact. The precise cause of that transient browser startup stall was not established. The new timeout recovery paths have been source-reviewed and compiled, not deliberately fault-tested. Final desktop handoff evidence: `docs/evidence/trainer-redesign-2026-10-26/14-final-desktop.png`.

Local Android preview: `build/android-dev/IronSync-trainer-dev.apk`, package `com.ironsync.app.dev`, installed separately from `com.ironsync.app`. It targets the local development server through adb reverse; it is **not a Play Store release**. `scripts/build-android-dev.ps1` restores the generated Capacitor config to production HTTPS in its `finally` block. Release Gradle tasks reject a loopback/cleartext server configuration.

The current local preview uses an isolated in-memory Supabase-compatible fixture with synthetic accounts and real application migrations. It does not modify production account or workout records. Restarting that fixture discards its synthetic data. The production build uses the project's configured production environment instead.

## Remaining public-release gates

1. Qualified trainer review of the expanded exercise data, classifications and ready workouts. The source count is not evidence that all technique advice is production approved.
2. Run the deferred regression/device/reconnect/accessibility checks on this final revision when testing is resumed. In particular, cover the new unstarted-session replacement, catalog selection drafts and onboarding return path.
3. Deploy the web revision to a preview, then production after its release gates. The native shell loads the hosted site; building an APK does not deploy Next.js.
4. Decide and complete the planned packaged offline client and migration of existing origin-scoped unsynced drafts before claiming full offline cold-start support. Current device-draft saving is not that guarantee.
5. Produce a versioned signed APK/AAB against the released backend/web revision, complete the Play declarations and internal release requirements, then publish. No Play submission occurred here.

Do not label this entire release "fully production verified" until those gates are satisfied. The requested development and visual/workflow changes are concrete in the working tree; release certification remains separate.
