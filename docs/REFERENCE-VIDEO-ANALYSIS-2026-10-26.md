# Reference video analysis — 26 October 2026

## Outcome

IronSync should become a **guided personal training app**: choose preferences, receive a plan, learn the movement, follow one exercise at a time, record actual performance, and continue where you stopped. The reference's exercise player is the central experience. A list of exercises with static photos does not reproduce it.

The user clarified that “product finder” means **a final polished product**, not a shopping or equipment marketplace.

The recording visibly labels the app **HOME WORKOUT**, and embedded instruction content carries **Leap Fitness** branding. This is consistent with Leap Fitness Group's [Home Workout — No Equipment listing](https://play.google.com/store/apps/details?id=homeworkout.homeworkouts.noequipment). Its predominantly bodyweight demonstration needs a gym-specific extension for IronSync: equipment, actual weight/reps, sets and progression.

## Evidence and limits

- User-supplied file: `C:/Users/Aa/Downloads/Mobile Devices/screen-20261026-000321.mp4`.
- Duration: **467.123 seconds / 7 minutes 47 seconds**. Portrait **720 × 1606**. One H.264 video stream; **no audio stream**.
- Reviewed 93 samples distributed across the recording, then extracted and inspected 20 named full-resolution frames and targeted adjacent frames around short transitions. This is a visual recording analysis, not an interactive audit of the source app.
- Approximate time ranges below describe flows. Named JPEG timestamps are exact extraction positions, not guaranteed transition boundaries.
- Local evidence: `docs/evidence/reference-video-2026-10-26/`. Evidence is ignored by Git and is not added to IronSync's production media library.
- No authentication, payment, cloud durability, accessibility semantics, real plan-generation algorithm, voice output or complete Report screen was tested in the source app. Visible controls are not proof of their implementation.
- Current IronSync comparisons below come from source inspection in this run. Previous device verification is separate evidence, not a fresh reference-app test.

![Six principal screens extracted from the supplied recording](evidence/reference-video-2026-10-26/reference-flow.jpg)

## Flow, in recording order

| Step | Recording | What is actually visible | Assessment and IronSync implication |
|---|---|---|---|
| 1. Preferences | 00:00–01:44 | Gender/avatar, focus area, goal, motivation, push-up ability, body concerns, activity, weekly target/first weekday, unit-aware weight and height; optional Health Connect prompt. | Clear one-question presentation and persistent Next action. Several questions create a long setup. Keep the visual pacing, resume drafts, and make optional choices genuinely optional. Gym experience must not be inferred from push-up count alone. |
| 2. Plan reveal | 01:45–01:59 | Generation progress, a personalized plan card with duration, level, body focus and equipment; Start now / homepage. | Clear result. The footage cannot establish that the percentage represents actual work or that the selected program is suitably individualized. IronSync should show real preparation stages and explain its plan selection. |
| 3. Session overview | 02:00–02:18, later revisited | Day 1, 11-minute estimate, 12 exercises, Warm Up / Training / Cool Down, thumbnails, durations, Edit, reorder handles and replace controls. | Strong preparation screen. Reorder/replace controls are visible; their end-to-end outcomes are not demonstrated. Add gym sets/reps/load targets while retaining the ordered session. |
| 4. Movement teaching | 02:18–03:15 | Exercise bottom sheet; looping illustrated movement, Video / Muscle / How to do tabs where available, duration +/- controls, instructions, focus muscles, common mistakes, breathing tips, previous/next exercise. A YouTube tutorial is opened. | Richer teaching than IronSync's two-position photos. Anatomy and motion need their own data and assets. Do not show empty tabs or depend on an external video to complete a workout. |
| 5. Preparation countdown | About 03:15–03:30 | Large movement demo, “Ready to go,” exercise name, circular countdown and skip control. | Clear transition into exercise. Provide an adjustable preparation interval and a visible skip option; do not make a long wait mandatory. |
| 6. Active workout | About 03:30–05:55 | One movement fills the screen, large remaining time, previous/pause/next controls, sequence progress, settings/media/feedback icons. Multiple poses establish animation rather than a static thumbnail. | This is the most important missing IronSync feature. Add a timed mode and a separate strength-set mode. A timer reaching zero must not claim that the user's reps were measured. |
| 7. Recovery intervals | Interleaved from about 03:45 | Blue rest screen, next exercise preview, countdown, Edit rest time, +20 seconds and Skip. | Good continuity: users see what comes next. Preserve rest deadlines across backgrounding and deduplicate transitions. Banner ads take space in the reference; IronSync's minimal training flow should stay clear. |
| 8. Pause / quit / continue | About 05:55–06:46 | Keep exercising, restart this exercise, do it later; quit-reason screen; later an overview showing Restart and Continue with 50% progress. Interstitial ads appear during exits. | Recovery is visible; persistence after process death is unproven. IronSync needs exact exercise/set restoration, explicit partial status, and a safe restart choice. It should not interrupt recovery with an ad. |
| 9. Effort feedback | About 06:47–06:51 | Too hard / Too easy / Just right, plus other feedback. | Simple useful input. The statement about adapting the next workout is not evidence of the actual adjustment algorithm. IronSync must record feedback and make any subsequent change explainable. |
| 10. Training and discovery | About 06:55–07:35, final screen | Weekly goal changing from 0/4 to 1/4, search, challenge cards, body focus, warm-up/stretch collections, goal filters, Discover and short workouts. | Useful browsing hierarchy. Full completion is not shown, so the weekly-goal counting rule cannot be inferred. IronSync should distinguish completed, partial, skipped and planned sessions. Search behavior itself is not demonstrated. |
| 11. Settings and integration entry points | About 07:36–07:40 | Backup/restore sign-in, workout/general settings, TTS voice, language, Health Connect, feedback and premium controls. Report is a tab but its content is not opened. | Useful preferences; voice and health sync remain unverified. Implement settings that actually change behavior. The video does not specify the Report screen, nutrition or account-deletion journey. |

## Accepted detailed frames

These images were extracted from this recording and visually checked. Incorrect transition/ad frames were rejected and replaced before inclusion.

| Evidence | Exact time | File |
|---|---:|---|
| Focus selection | 00:12 | [01-focus](evidence/reference-video-2026-10-26/01-focus.jpg) |
| Goal selection | 00:27 | [02-goal](evidence/reference-video-2026-10-26/02-goal.jpg) |
| Body concerns | 00:45 | [03-concerns](evidence/reference-video-2026-10-26/03-concerns.jpg) |
| Weekly schedule | 01:09 | [04-schedule](evidence/reference-video-2026-10-26/04-schedule.jpg) |
| Measurements | 01:36 | [05-measurements](evidence/reference-video-2026-10-26/05-measurements.jpg) |
| Plan ready | 01:54 | [06-plan-ready](evidence/reference-video-2026-10-26/06-plan-ready.jpg) |
| Session list | 02:04 | [07-workout-overview](evidence/reference-video-2026-10-26/07-workout-overview.jpg) |
| Animated guide | 02:27 | [08-exercise-guide](evidence/reference-video-2026-10-26/08-exercise-guide.jpg) |
| Anatomy tab | 03:07 | [09-muscle-view](evidence/reference-video-2026-10-26/09-muscle-view.jpg) |
| Ready countdown | 03:22 | [10-ready](evidence/reference-video-2026-10-26/10-ready.jpg) |
| Active session | 03:34 | [11-active-player](evidence/reference-video-2026-10-26/11-active-player.jpg) |
| Rest with next exercise | 03:52 | [12-rest-preview](evidence/reference-video-2026-10-26/12-rest-preview.jpg) |
| Pause choices | 05:57 | [13-exit-resume](evidence/reference-video-2026-10-26/13-exit-resume.jpg) |
| Quit reasons | 06:05 | [14-exit-reason](evidence/reference-video-2026-10-26/14-exit-reason.jpg) |
| Continue at 50% | 06:22 | [15-continue-progress](evidence/reference-video-2026-10-26/15-continue-progress.jpg) |
| Effort feedback | 06:48 | [16-effort-feedback](evidence/reference-video-2026-10-26/16-effort-feedback.jpg) |
| Home / challenges | 07:04 | [17-training-home](evidence/reference-video-2026-10-26/17-training-home.jpg) |
| Discover | 07:32 | [18-discover](evidence/reference-video-2026-10-26/18-discover.jpg) |
| Settings | 07:37 | [19-settings](evidence/reference-video-2026-10-26/19-settings.jpg) |
| Final home | 07:46 | [20-final](evidence/reference-video-2026-10-26/20-final.jpg) |

## Current IronSync: reuse and replace

| Area | Source inspected | Current behavior | Required work |
|---|---|---|---|
| Preferences | `components/consumer/Onboarding.tsx`, `lib/program/types.ts` | Goals, body details, training days/equipment and food preferences. | Reference-style visual steps, focus area, units, training location, retained draft and clear plan reveal. |
| Plan | `lib/program/generate.ts`, `components/consumer/TrainingPages.tsx` | Deterministic starter schedules and immutable program snapshots. | Warm-up/main/cooldown structure, substitutions, progression, effort feedback and plan explanation. |
| Teaching | `components/consumer/ExerciseGuide.tsx`, `lib/program/exercises.ts` | 18 training movements, 36 local photos, original cues; a separate public guide catalog. | One canonical exercise identity, original animations, muscle views, mistakes, breathing and camera variants. |
| Workout | `components/workout/WorkoutWorkspace.tsx` | Scrollable set table, weights/reps, timed holds, rest timer. | Full-screen sequential coach with timed and rep-based modes, pause/continue/restart and session summary. |
| Durability | `lib/workouts/store.ts` | Account-scoped local draft, debounced cloud save, pending mutation replay and conflict resolution. | Preserve this foundation; add durable player position, active time, asset downloads and true offline cold launch. |
| Duration | `lib/workouts/model.ts` | Elapsed seconds = now/end minus initial start. | Track active intervals. A workout resumed the next day must not count the entire night as exercise. This limitation is confirmed in code. |
| Outcomes | Workout schema and Calendar | Session status is `active` or `completed`; calendar has existing skip/rest/planned semantics. | Represent pause/partial/abandoned separately from completion without losing old records. |
| Nutrition | `lib/program/foods.ts`, `FoodPage.tsx` | Seven-day suggested menus using 18 sourced food records. | More practical meals, substitutions and separate eaten-food logging. Nutrition is a prior user requirement, not demonstrated in this video. |
| Android | `capacitor.config.ts`, `app/mobile/page.tsx` | Native shell loads the hosted Next.js dashboard; reconnect fallback is local. | Package the actual training client and essential media for offline use. This requires an auth/API migration, not merely removing the remote URL. |

## Design and accessibility findings

Retain the white canvas, strong black headings, blue/cyan primary actions, consistent illustrated exercise performer, large countdowns and one clear action per state. Build original IronSync assets and copy in this visual direction.

The small pale controls over the animation and anatomy labels have potential contrast/readability problems. Exact contrast ratios, screen-reader names, focus order and touch sizes cannot be certified from a recording. IronSync should provide tested 48-dp targets, readable labels, text resizing, visible focus, reduced-motion handling and captions/text equivalents for voice cues. Muscle highlighting must include names rather than relying only on color.

The most consequential product improvements are: trustworthy progression; keeping a partially completed workout; clear distinction between planned and performed exercise; fast offline access in the gym; and movement demonstrations that have been checked for technique. Decorative hero cards come after these.

## Comparator context

This is focused feature research from official sources, not a hands-on audit of other competitors.

| Reference | Relevant strength | IronSync use |
|---|---|---|
| [Leap Home Workout](https://play.google.com/store/apps/details?id=homeworkout.homeworkouts.noequipment) | Bodyweight programs and the visually guided experience shown in the supplied recording. | Primary screen and interaction reference. |
| [Hevy features](https://www.hevyapp.com/features/) and [official guide](https://help.hevyapp.com/hc/en-us/articles/33106320824727-Everything-You-Need-to-Know-About-the-Hevy-App-2026-Features-Guide) | Sets/reps/load logging, previous performance, routines, rest tools and progress. | Gym logging completeness alongside the reference's player. |
| [Fitbod adaptation](https://help.fitbod.me/hc/en-us/articles/43492523917207-How-does-Fitbod-adapt-as-I-get-stronger) | Recommendations change with logged performance and training breaks. | Explainable next-session progression rather than regenerating a random plan. |

The resulting specification and development order are in [the rebuild plan](TRAINER-APP-REBUILD-PLAN-2026-10-26.md).
