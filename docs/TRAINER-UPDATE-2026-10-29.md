# IronSync trainer update — 29 October 2026

## Delivered locally

- Shared, responsive welcome/sign-in design for `/` and `/auth`, with original SVG art, concise text, sign-in/join tabs and password visibility control.
- Onboarding artwork, numbered step navigation, optional-step skipping and direct step switching. Required body inputs still require real values; incomplete review returns to the missing step without inventing measurements.
- Monthly meal calendar using actual calendar dates, weekly menu rotation, distinct breakfast/lunch/dinner/snack/pre/post colours, ingredient and portion editing, and recalculated macros. Training-day pre/post portions are redistributed from breakfast rather than added to daily energy.
- Edits save as new immutable owner-scoped `training_programs` revisions. The authenticated owner is obtained on the server; strict schemas, same-origin checks and revision conflicts prevent spoofing and silent concurrent overwrites. Workout schedules/start dates are preserved. No new database migration is needed for meal edits.
- Preparation instructions for all 18 foods in the existing USDA catalog. Six food entries have curated direct YouTube links (rice, brown rice, roti, chickpeas, eggs, chicken); the other entries explicitly open related YouTube search results. Video ingredients and portions may differ from the meal card. Prices are not invented or presented as live price comparisons.
- `/dashboard/coach` provides Gemini conversation, English/Hindi/Hinglish questions, user-scoped tab-session history, retryable errors and optional plan sharing. Plan sharing is off by default. Email and body measurements are not automatically attached. Privacy copy documents Google processing and local chat storage.
- Server-only `GEMINI_API_KEY`; optional `GEMINI_COACH_MODEL` defaults to `gemini-3.5-flash-lite`. Authenticated requests use durable existing rate limits of 8/minute and 60/day, bounded bodies and timeouts. Responses do not expose upstream secrets/errors. This is AI guidance, not a human trainer or medical assessment.
- Shared square video support is ready for individually reviewed exercise clips, with photo fallback, reduced-motion handling and playback pause when hidden.
- Removed stale homepage-anchor destinations from public navigation. The preview page has a dedicated layout.

## One approved-budget Flow sample

The user authorized **one sample at 20 credits**, then review before any more generation. Exactly one Flow generation was submitted; no subscription/extra credits purchased.

- Flow project: https://flow.google.com/project/89832c86-80b5-41fd-ba36-fb69a49e28a9
- Result: https://flow.google.com/project/89832c86-80b5-41fd-ba36-fb69a49e28a9/edit/2bfc1775-bd10-469e-878f-aace542e9f37
- Model: Veo 3.1 Fast, portrait 9:16, one output, 8 seconds.
- Prompt direction: adult trainer, red shirt/black shorts, fixed three-quarter side view, slow bodyweight squats, whole body inside an upper square, lower region blank, no speech/music.
- Original download: 720 × 1280. Actual content was slightly inset, so the square crop is `crop=648:648:36:20`; audio removed and MP4 optimized for playback.
- Files: `public/trainer/demos/bodyweight-squat-sample.mp4` and matching JPG.
- Review page: `/exercise-demo-preview` (noindex).
- **Not approved for instructional use:** squat depth and repeated movement are inconsistent. Its manifest status is `sample`, so normal exercise/workout pages still display the existing reference images. One squat clip is never substituted for other movements.

## Verification

- Vitest: **91 tests passed in 11 files**, including 14 new meal/coach tests covering ownership, conflicts, diet/allergy restrictions, date-specific edits, calendar lengths, calorie redistribution, role validation, quotas and sanitized provider errors.
- TypeScript: passed.
- Optimized Next.js production build: passed, 79 static pages generated. Existing font/image lint warnings remain in older components; no build-blocking errors.
- Browser checks at 320, 390 and 1280 CSS-pixel widths: welcome layout, sign-in/join/reset switching, reset return button, numbered onboarding navigation, skip, required-detail validation and successful onboarding save.
- Isolated local Supabase-compatible fixture with real migrations: changed lunch brown rice to 200 g potatoes, saved successfully, refreshed and verified the changed meal and updated totals persisted. Training day displayed pre/post cards. Actual user plans/workout history were not modified for these checks.
- Live Gemini call through the app API returned a Hindi warm-up response (HTTP 200). Chat restored after refresh. Narrow-screen composer overflow and raw bold formatting were fixed.
- Sample browser playback: 648 × 648, 8 seconds, playing, no media error.
- Test browser console: no recorded errors/warnings in the final observed session.
- Evidence screenshots: `docs/evidence/2026-10-29/` (ignored local artifacts).
- Isolated test server and fixture were stopped; the actual local phone preview on port 3100 remains available. Temporary viewport override reset.

## Remaining before a production rollout

1. Review the sample's visual direction. Any further paid Flow generation requires the user's next approval; movement quality must also pass review before a clip is enabled.
2. Google AI Studio is signed in as `the requested Google account`, but API-key listing returned permission-denied/loading failures. The user authorized Gemini terms acceptance; the consent flow did not provide a verifiable successful completion. The pre-existing server key works, but its account/project ownership has **not** been confirmed. No new key or billing account was created.
3. Replace the remaining YouTube search links with individually reviewed preparation videos as content curation proceeds. The current links are labelled honestly.
4. Configure the server-only Gemini variables in the production host and confirm the existing rate-limit RPC migration/service key there. Production quota, billing and privacy suitability need a real rollout check.
5. This turn did not deploy the live site, rebuild/sign an Android release, or claim Play Store readiness. Device-specific keyboard/lifecycle checks and live authenticated meal-save verification remain release checks.

## Source links

- Gemini API: https://ai.google.dev/api/generate-content
- Models: https://ai.google.dev/gemini-api/docs/models
- Food data: https://fdc.nal.usda.gov/
- Rice: https://www.youtube.com/watch?v=Xx7sxWI9FNI
- Roti: https://hebbarskitchen.com/HOW-TO-MAKE-ROTI-SOFT-CHAPATI/ (creator's embedded video: https://www.youtube.com/watch?v=fJSihFdyQ2U)
- Chickpeas: https://www.youtube.com/watch?v=zoUz8d_e-Ww
- Eggs: https://www.youtube.com/watch?v=3CnAQzEiuvQ
- Chicken: https://www.youtube.com/watch?v=1TlVgW-pM5g
