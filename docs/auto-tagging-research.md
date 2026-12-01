# Auto-tagging game film: what worked on a real game

Research from 1 December 2026, on the CDC/AAUBI vs CN Natação game (5 videos, one per quarter, 90 minutes, 1080p from a phone in the stands). The goal was to find plays and patterns automatically, then check which parts the app could do itself, offline, on all three platforms.

The scripts are in `~/Movies/Basketball/CDC-AAUBI vs CN Natacao 2026-11-29/analysis/scripts/`, and the results are in the `report.md` next to them.

## What was tried

| Step | Tool used here | Result | Fit for the app |
|---|---|---|---|
| Read the score bug | ffmpeg crop at 2 fps + Apple Vision OCR (Swift) | Read all 10,775 samples, final and quarter scores exact | Yes, with a cross-platform reader (below) |
| Score, clock and shot-clock events to possessions | Python rules on the timeline | 152 possessions; every basket placed to the second | Yes, pure logic |
| Attack direction without a score bug | Camera pan from phase correlation on the top of the frame | 40 of 41 baskets right where the pan was clear; ends swap at half time as they should | Maybe, needs image maths in JS or a native module |
| Players and ball | YOLO11m (Ultralytics) on the Apple GPU | All 10 players, both referees and the ball found in a test frame; jersey colour separates teams | Later; needs a court mapping to be useful |
| How each basket was created | A vision model looking at 12-frame strips | 1 high, 17 medium, 25 low confidence out of 43; team patterns consistent | No, not offline |

## 1. Score-bug reader (recommended first)

This one is worth building. Many club streams and some phone apps burn a score bug into the video, and this game's bug gave us:

- every basket and free throw, with its value and the second it happened,
- the game clock and quarter for every moment, which can fill a clip's quarter field and title on its own,
- shot-clock resets. A reset to 24 means the ball changed hands, and a reset to 14 means an offensive rebound or a kept possession. That gives possessions and second-chance points,
- team fouls per quarter.

Three things in the data had to be cleaned:

- The table often enters a basket in steps, `+1` then `+1` while play goes on, and once a `+2` and `+1` for a three. Steps less than 8 s apart with the clock running belong together. I checked two on video and both were right.
- Two free throws are sometimes entered as one `+2` with the clock stopped. If the clock didn't move for 10 s around the change, it was free throws.
- The bug updates 1 to 4 s after the ball goes in. A clip should start about 9 s before the change and end 1.5 s after it.

OCR in the app: Apple Vision is macOS-only. Options:

- **Digit templates.** A bug uses one font. Have the coach draw a box around each field once (home score, away score, clock, shot clock), cut the digits from a few frames, and match them with plain pixel comparison. No dependency, fast, and the most accurate for a fixed font. This is what I'd build.
- **tesseract.js** (Apache-2.0, WASM). Works anywhere but is slower and weaker on small bold digits. Use it as the fallback for a bug with no template.

Frames come from the bundled ffmpeg (`-vf fps=2,crop=...` to a pipe), so nothing new ships. One 25-minute quarter is about 3,000 small crops.

What it gives the coach: open a game, mark the bug once, and get a draft clip for every basket, tagged by team, 2PT or 3PT, transition, second chance or late clock, plus a possession and run summary. The coach deletes or fixes what's wrong and cuts the clips.

## 2. Attack direction from the camera

Useful when there's no score bug, which is most phone footage. The camera follows the ball, so the pan angle says which basket is being attacked. Integrating the frame-to-frame horizontal shift of the top third of the frame (walls and banners, no players), with a 60 s rolling median taken off for drift, gave 40 of 41 baskets on the right side whenever the pan was clear (|pan| > 50 px at 480 px width). Readings near zero are unusable.

In the app this needs phase correlation (an FFT) on small grayscale frames. That's possible in JS on 480x110 frames, but it should be prototyped before promising anything. It answers "which team had the ball" and nothing else. Without a score bug there is still no score, no clock and no basket detection.

## 3. Player and ball detection

YOLO11m found everyone, including the ball, at 1280 px input. It also found spectators and the bench, which a court mask would remove. In the app it would run through `onnxruntime-node` (MIT) with exported weights. Ultralytics YOLO is AGPL-3.0, which matches the app's licence. The model is 39 MB.

It isn't worth adding yet. Positions in the frame mean nothing while the camera pans, so spacing, shot location and player tracking all need a court mapping (homography) per frame from the court lines. That's a project in itself, and the score-bug work delivers more for much less.

## 4. Play-type classification

Telling a pick and roll from a drive from a putback took a vision model looking at frame strips, and confidence was low on a wide phone shot. It can't run offline in the app, and it would send club footage to a server. Not recommended. The score-bug categories (transition, second chance, late clock, 3PT) are what coaches can trust, and the app already lets them add their own play types.

## Suggested order

1. Score-bug reader with digit templates, draft clips for every basket, and the possession summary. Write a plan for it in `plans/`.
2. Fill the quarter field and game clock in clip titles from the bug, even for clips the coach cuts by hand.
3. A pan-direction prototype, only if coaches ask for footage without a bug.
