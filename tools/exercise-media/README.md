# Original IronSync exercise illustrations

**Current product decision (26 October 2026):** the user requested static images for now. `ExerciseMedia` renders exact exercise photos or original still posters and does not load/play MP4s. The motion source and draft loops below are retained for a later, trainer-reviewed media phase; autoplay/pause behavior described in the original implementation is no longer active.

`render.py` builds an original procedural character and analytical motion in Blender. It uses no downloaded character, stock animation or frames from the reference app. The four short silent loops are movement illustrations, not motion capture, clinical advice or proof of trainer review.

Render with Blender 5.2 (600 × 600, 24 fps, 72 frames):

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --python tools/exercise-media/render.py -- --exercise bodyweight-squat
ffmpeg -framerate 24 -i build/exercise-frames/bodyweight-squat/frame-%04d.png -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart public/trainer/movements/bodyweight-squat/demo.mp4
ffmpeg -i build/exercise-frames/bodyweight-squat/frame-0018.png -frames:v 1 -quality 88 public/trainer/movements/bodyweight-squat/poster.webp
```

Movement IDs: `arm-circles`, `bodyweight-squat`, `standing-dumbbell-curl`, `recovery-breathing`. Output `.blend` files and frames remain in ignored `build/`; the reproducible script is the source of truth. MP4s are local first-party assets with poster and text fallbacks. Autoplay respects reduced motion. Pause controls are available.

The hero `public/trainer/coach-hero.png` was generated specifically for IronSync using OpenAI ImageGen on 2026-10-26. It is decorative. Existing exercise photos retain their separate attribution in `public/training/ATTRIBUTION.md`.

Before a general release, have a qualified trainer review the movement trajectories and the associated cues. Only these four IDs claim animated coverage; other exercises show their own two-position photos. Do not substitute a generic clip for a different exercise.
