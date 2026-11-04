# IronSync UI and workflow review — 2026-10-28

**Final result: passed** — for the reviewed browser screens and local workflows. This is not a live-service or Android release certification.

## Findings and fixes

| Priority | Finding and impact | Fix and post-fix evidence |
| --- | --- | --- |
| P1 | A missing cloud row left a saved device workout blocked with no recovery action. Observed with the retained local workout against a fresh isolated database. | Explicit Restore device copy preserves a backup, keeps every set and creates a separate session. Actual recovery, sync and reload reached 2/10 saved sets; `06-reload-saved.png`. Regression covered in workout-store tests. |
| P1 | A slow refresh could replace a newer saved workout; plan/calendar responses could also arrive out of order. | Mutation/revision and request-generation guards; calendar cancellation and bounded waits. Store regression verifies 18 reps remain after a stale response. |
| P2 | Theme initialization, library restoration and changing rest-screen backgrounds produced visual changes unrelated to the current action. | Theme applied before first paint; native color scheme follows toggles; restoration gates; reserved photo geometry with both positions mounted; stable rest surface and sync label. `04-rest-mobile.png`, `10-filters-restored.png`, `13-dark-reload.png`. |
| P2 | Home split the workout action and actual routine across marketing imagery and multiple sections. | Single prominent session card with Start/Continue, followed by week and shortcuts. `compare-home.png`, `18-home-final.png`. |
| P2 | Initial new nutrition summary inherited a white surface; values lost contrast. | Explicit dark panel selector takes precedence over the shared card. Inspected both themes after correction; `11-food-mobile.png`, `14-food-dark.png`. |
| P2 | Tablet header tagline wrapped and coach's head cropped at the wider image ratio. | Tagline appears at large widths; image focal point moved upward. `17-home-tablet.png`. |

No remaining actionable P0/P1/P2 visual finding was observed on the reviewed surfaces. At 320px the menu-energy label wraps while other labels do not; values remain readable and no horizontal overflow occurs (P3 polish).

## Source and comparison

Original design direction: `C:/Users/Aa/Downloads/Mobile Devices/screen-20261026-000321.mp4`, with frames in `docs/evidence/reference-video-2026-10-26/`. The user's black/red/white palette, still photographs and exercise catalog override the source's blue/moving demonstrations. No pixel-identical clone is claimed.

Immediate before image: `docs/evidence/trainer-redesign-2026-10-26/15-final-mobile.png`. Current image: `docs/evidence/trainer-polish-2026-10-28/18-home-final.png`. Both returned captures measure 380 × 822 pixels for the requested 390 × 844 CSS viewport. The browser capture scales the output; both were normalized proportionally into 390 × 844 panels. No density difference was scored as a defect.

Full-view comparison: `docs/evidence/trainer-polish-2026-10-28/compare-home.png` (796 × 844), inspected with both screens in the same input. Current preview: `redesign-preview.png` (1202 × 844), assembled from actual Home, Explore and Sound captures. Home state intentionally differs: before shows an active workout, after shows the next session following a saved partial workout. `02-home-mobile.png` also records the new Continue state.

The standalone 390px captures make controls, labels and text legible, so no further cropped comparison was needed. Original imagery is retained, not replaced with CSS artwork. The previous comparison history is preserved in `docs/design-qa-2026-10-26.md`.

## Required design surfaces

| Surface | Review |
| --- | --- |
| Typography | Inter with strong 30px mobile headings and quieter supporting labels; short onboarding questions, readable exercise names and form labels. Long food heading wraps at 320px without clipping. |
| Spacing and layout | Consistent page margins, 22px panels, clear primary action, 44–56px main targets. Stable reserved imagery. Mobile bottom navigation; desktop top navigation and two-column home. |
| Colors and tokens | Black/white surfaces, red actions and selection, grayscale photos. Explicit dark-panel contrast in both themes; dark reload and native control scheme verified. |
| Image quality | Existing original hero plus source-specific exercise photographs. Position switch uses exact movement photos and preserves limbs/equipment via contain sizing. Lower-resolution source photos remain a content quality limit. |
| Copy and content | Real catalog counts; current plan/session data; partial sessions distinguished from completed; nutrition presented as estimated starter suggestions. Sound has explicit controls and no autoplay. |

## Browser evidence and interactions

Evidence folder: `docs/evidence/trainer-polish-2026-10-28/`.

- 390 × 844: completed all 11 onboarding steps, saved the plan, opened workout, enabled music, previewed cue, resumed countdown, logged 12 reps, paused, refreshed and verified 2/10 sets, saved partial session, found calendar record.
- Exercise library: searched curl, selected Arms and Dumbbells (30 matches), selected an exercise, opened detail, switched photo position, returned to preserved query, filters and selection.
- Food/Profile: reviewed updated surfaces, device sound preferences, dark theme, reload and return to light.
- 320 × 740: Food; no horizontal overflow (310px content width plus scrollbar).
- 768 × 1024: Home/tablet header, hero crop and layout.
- 1280 × 900: Home/desktop navigation and two-column layout.
- Browser console: no warnings/errors returned at the final reviewed state. This does not imply an exhaustive browser/device matrix.

Audio controls worked without an unavailable-audio message; actual perceived volume and speaker quality were not measured. Engine tests verify no playback before unlock, stop on pause/mute/disposal and no repeated cue on sync renders.

## Verification and implementation checklist

- [x] 77 automated tests across 9 files passed.
- [x] Local API integration passed: authentication isolation, validation, origin checks, concurrent saves, persisted skip/undo and bounded history.
- [x] Production compilation, lint/type validation and generation of all 78 static pages passed. Existing font/legacy image warnings remain; no new component lint warning remains.
- [x] Responsive screen review, saved-set reload and before/after comparison completed.
- [ ] Physical Android audio/interruptions, production-cloud smoke test, catalog trainer review and versioned signed release remain separate release gates.
