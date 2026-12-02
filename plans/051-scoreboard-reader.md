# Plan 051: Read the score bug burned into a game video and draft a clip for every basket (four stacked PRs)

> **Executor instructions**: Follow this plan stage by stage. Each stage is one
> PR stacked on the one before. Run every verification command and confirm the
> expected result before moving on. If anything in "STOP conditions" happens,
> stop and report. When done, update this plan's row in `plans/README.md`
> (row 051, added with this plan).
>
> **Drift check (run first)**:
> `git diff --stat cb7b987..HEAD -- src/main/main.ts src/main/preload.ts src/main/database.ts src/main/projectVideos.ts src/main/playable.ts src/types/global.d.ts src/renderer/App.tsx src/renderer/components/GameBand.tsx src/renderer/components/ClipCreator.tsx src/i18n/locales package.json`
> Before Stage 1 it must print nothing. Before a later stage, check that `main`
> has not moved under the stack: `git diff --stat <previous stage tip>...origin/main -- <same paths>`
> must print nothing.

## Status

- **Priority**: P2
- **Effort**: L
- **Risk**: MEDIUM (new IPC that spawns ffmpeg, two new tables; the feature is opt-in, so nothing runs for a coach who never presses the button)
- **Depends on**: none. Stages stack 1 to 4.
- **Repo**: `app` (`kauredo/basketball-video-analyzer`)
- **Category**: direction
- **Planned at**: commit `cb7b987`, 2026-12-01
- **Research**: `docs/auto-tagging-research.md` (ships in Stage 1)

## Why this matters

Many club streams burn a score bug into the video: both scores, the game
clock, often the shot clock. A prototype on a real game (CDC/AAUBI 73-70 CN
Natação, 29 Nov 2026, five videos) read the bug on all 10,775 half-second
samples, matched every quarter score, and turned the readings into every
basket with its value, team, quarter, game clock and how the possession went.
The prototype used Apple Vision and Python, which the app can't ship. This plan
puts the same pipeline in the app with no new dependency: the bundled ffmpeg
crops the bug, and plain TypeScript reads the digits by template matching.

## Decisions (made with the owner, do not reopen)

1. **Opt-in.** A "Read the scoreboard" button on the game band, labelled
   Experimental. Nothing runs until the coach starts it. No plugin system and
   no new npm dependency.
2. **Versatile, not tuned to one bug.** The owner asked for this explicitly.
   - The coach draws a box around each field on a frame of the video. Only the
     two scores are required. Game clock and shot clock are optional, and the
     pipeline degrades when they are missing (no clock: no free-throw pairs
     from a stopped clock and no period changes; no shot clock: no phases).
   - Digits are learned from the bug itself, per field, so each field can have
     its own font and colours. Each field is binarised on its own (Otsu), and
     the minority class is the text, so any text colour on any background
     works. Glyphs are split by column gaps. A glyph shorter than 55% of the
     tallest one in its field is a separator (a colon or a dot).
   - Clock text with a separator is `m:ss`, or `s.t` (tenths, last minute) when
     one digit follows the separator. Without a separator, 3 or 4 digits are
     `mss`/`mmss`, and 1 or 2 digits are seconds. The shot clock may show
     tenths too (`4.2` is 4).
   - The period length is not assumed. A new period starts when the game clock
     jumps up by more than 60 s. The coach picks quarters or halves and the
     first video's starting period. In a game of quarters, period 5 and later
     are `OT`. In a game of halves, clips get no quarter value (the field only
     holds `Q1`-`Q4`/`OT`) and titles say `H1`, `H2`, `OT`.
   - The shot clock's full value is not assumed (24, 30 or 35). It is the most
     common value the clock rises to. A rise of 3 or more to within 4 of that
     value is a new possession. A rise to a lower value of at least 10 (14 in
     FIBA and NBA, 20 in NCAA) means the same team kept the ball.
   - Boxes are stored normalised (0 to 1) so a project whose videos differ in
     resolution reuses them. Glyphs are normalised to 12x18, so a small change
     in scale still matches.
   - Not supported, and the UI copy says so: a physical scoreboard filmed by a
     moving camera (the boxes must stay put in the frame).
3. **Teaching the digits.** The app samples 40 frames across the project's
   videos and segments every field. It shows the frame with the most glyphs no
   learned digit matches and asks the coach to type what each field shows.
   Repeat until every sampled frame reads, or the coach stops (after at least
   one frame). The coach can skip a
   frame when the bug is hidden. All of this runs in the renderer, on pure
   functions from Stage 1.
4. **Timeline rules, ported from the prototype:**
   - Stabilise: a score or period value changes only when it holds for 3
     samples, and scores only go up.
   - Score steps by the same team within 8 s, with the game clock running
     between them, are one basket.
   - Free throws: a `+1`, or a `+2` while the clock stood still from 10 s before
     to 5 s after the change.
   - Phase of a field goal: second chance if the last shot-clock reset was a
     partial one; transition if 8 s or less of the shot clock had run after a
     full reset; late clock if 5 s or less were left; half court otherwise.
     The shot clock value is the last readable sample in the 3 s before the
     score changed.
   - Clip window: 9 s before the score change to 1.5 s after.
5. **Review, then cut.** A list of draft clips (period, game clock, team,
   value, phase), with checkboxes and free throws off by default. Cutting goes
   through the existing `cutVideoClip` IPC from the renderer. Categories are
   top-level (`parent_id: null`), reused when one with the same name exists in
   the project, and otherwise created with colours from `CATEGORY_SWATCHES`
   (`src/shared/categoryPalette.ts:36`): "<team> basket", Transition, Half
   court, Late clock, Second chance, 3PT, Free throws.
6. **Stored per project.** The layout (boxes, team names, period settings and
   the learned templates) is stored per project, and each reading per project
   video row. Reopening goes straight to the review, a new video can be read
   without teaching again, and clips the coach cuts by hand get the period and
   game clock filled in (Stage 4).

## Shapes (shared by every stage)

```ts
// src/shared/scoreboardGlyphs.ts
export type FieldKey = "home" | "away" | "clock" | "shot";
export interface GrayImage { width: number; height: number; data: Uint8Array }
export interface Box { x: number; y: number; w: number; h: number }      // pixels inside a GrayImage
export interface Glyph { bitmap: number[]; aspect: number; separator: boolean } // bitmap: 12*18 values 0..1
export interface Template { label: string; bitmap: number[]; aspect: number }   // label "0".."9"

// src/shared/scoreboardLayout.ts (Stage 3)
export interface NormBox { x: number; y: number; w: number; h: number } // 0..1 of the displayed frame
export interface ScoreboardLayout {
  version: 1;
  boxes: { home: NormBox; away: NormBox; clock?: NormBox; shot?: NormBox };
  teams: { home: string; away: string };
  periods: "quarters" | "halves";
  firstPeriod: number;                              // 1-based, for the first video in project order
  templates: Partial<Record<FieldKey, Template[]>>;
}

// src/shared/scoreboardTimeline.ts (Stage 2)
export interface Sample { video: number; t: number; home: number | null; away: number | null; clock: number | null; shot: number | null }
export type Phase = "transition" | "half court" | "late clock" | "second chance";
export interface Play { video: number; t: number; team: "home" | "away"; pts: number; kind: "FT" | "2PT" | "3PT"; period: number; clock: number | null; shotLeft: number | null; phase: Phase | null; home: number; away: number }
export interface DraftClip { video: number; start: number; end: number; play: Play }
```

`Sample.video` is the index of the recording in `listProjectVideos(db, projectId)`
order (`ORDER BY id`, `src/main/projectVideos.ts:60`), which is the order the
renderer already holds in `recordings`. A draft maps back to
`recordings[draft.video].video_path` for `cutVideoClip`.

## Current state (at `cb7b987`)

- ffmpeg path: `src/main/main.ts:146-150` (`ffmpegPath`). Inputs always pass
  `FILE_INPUT_ONLY = ["-protocol_whitelist", "file"]` (`main.ts:695`).
  `probeVideo` (`main.ts:709`) uses `parseProbe` (`src/main/playable.ts:26`),
  which returns container, duration and codecs but no frame size.
- Single-frame grab: `export-annotated-frame` (`main.ts:988-994`, fluent-ffmpeg
  `seekInput` + `-frames:v 1`).
- Long ffmpeg jobs with progress and cancel: the `conversion` slot
  (`main.ts:719`), `runConversion` (`main.ts:746-810`), its cancel (`812-818`), `before-quit` (`main.ts:2457-2470`)
  kills it.
- Paths: `allowedInputPath` (`main.ts:936-948`) checks a path is a known video
  and calls `assertReceived`. Project videos: `listProjectVideos`
  (`projectVideos.ts:60`) and `getProjectVideos(id)` (`database.ts:912`).
  `relinkVideoPath` (`database.ts:1008`) wraps `relinkVideoRows`, whose
  `UPDATE project_videos` (`src/main/relink.ts:28`) keeps the row id.
- Migrations: `migrateProjectVideos(db)` is called from `setupDatabase`
  (`database.ts:153`). `resetDatabase` (`database.ts:1605`) drops only clips
  and categories.
- Clip cutting: `cut-video-clip` (`main.ts:1137`); quarter is one of
  `Q1 Q2 Q3 Q4 OT` (`ClipCreator.tsx:484`).
- The game band: `src/renderer/components/GameBand.tsx`, rendered at
  `App.tsx:953`.
- Clip titles from video time: quick tag `App.tsx:777-781`, Clip Creator
  default title `ClipCreator.tsx:237-242`. Quarter state `App.tsx:147`.
- Renderer API type: `src/types/global.d.ts`; bridge: `src/main/preload.ts`.
- Tests: `npm test` (`package.json:19`) globs `src/main/*.test.mts`,
  `src/shared/*.test.mts`, `src/renderer/utils/*.test.mts`,
  `scripts/*.test.mts`, imports only Node built-ins.
- i18n: 11 files in `src/i18n/locales/`; `npm run lint:locales` fails on a
  missing key.

## Fixtures

Made once from the prototype's files, which live outside the repo at
`~/Movies/Basketball/CDC-AAUBI vs CN Natacao 2026-11-29/analysis/data/` and the
crops at `<session scratchpad>/analysis/bugs/<01..05>/NNNNN.png` (820x110 PNGs
of `crop=820:110:550:970` at 2 fps, frame N is at t = (N-1)/2 s; the full path
and the regeneration command are under Executor decisions). Commit the
results, not the sources:

- `src/shared/fixtures/scoreboard/bug-frames.gray.gz`: N frames of 820x110
  8-bit grayscale, concatenated, gzipped (convert with
  `ffmpeg -i NNNNN.png -pix_fmt gray -f rawvideo -`).
- `src/shared/fixtures/scoreboard/bug-frames.json`: per frame its source, and
  the values Vision read (`home`, `away`, `clock` in seconds, `shot`) from
  `states.json`; and the four field boxes in pixels.
- `src/shared/fixtures/scoreboard/game-states.csv.gz`: `video,t,home,away,clock,shot`
  for all 10,775 samples, from `states.json` (video "01".."05" becomes 0..4).
- `src/shared/fixtures/scoreboard/game-field-goals.json`: the 43 field goals
  confirmed on video, `{video, t, team, pts}`, from `fg-reviewed.json` rows with
  `status: "fg"`. The prototype's raw rules found 46 field goals; video review
  turned 3 into free throws entered as `+2` and 1 into a table correction.

If the sources are gone, STOP: the tests need real data.

## Commands

- `npm test` (all green), `npx tsc --noEmit -p .` (no errors), `npm run build`
  (runs lint:locales, tsc, webpack).

## Stages

### Stage 1: frame sampler and digit reader (`feat/scoreboard-glyphs`)

Files:
- `src/shared/scoreboardGlyphs.ts` + test: the API below.
- `src/main/scoreboardFrames.ts` + test: `cropFilter(region, frame)` builds the
  `crop=w:h:x:y` from a normalised region and the frame size (even sizes,
  clamped inside the frame), and `RawFrames` splits ffmpeg `rawvideo` stdout
  chunks into whole frames of `w*h` bytes.
- `src/main/playable.ts` + test: `parseProbe` also returns `width` and
  `height` of the first video stream as displayed (swapped when the stream has
  a 90° or 270° rotation in its side data).
- fixtures above, and `docs/auto-tagging-research.md`.

```ts
export function segmentField(img: GrayImage, box: Box): Glyph[];
export function glyphDistance(a: Glyph | Template, b: Glyph | Template): number; // 0 same, 1 opposite
export function labelGlyphs(glyphs: Glyph[], text: string): Template[] | null; // null when the digit count doesn't match
export function unknownGlyphs(glyphs: Glyph[], templates: Template[]): number; // glyphs no template is near
export function nextFrameToTeach(unknownPerFrame: number[], skipped: Set<number>): number | null;
export function readField(img: GrayImage, box: Box, templates: Template[]): string | null; // digits, ":" for a separator; null when a glyph matches nothing
export function parseScore(text: string | null): number | null;
export function parseClock(text: string | null): number | null; // seconds
export function parseShot(text: string | null): number | null;
```

Done when: learning from 4 labelled frames and reading 40 others agrees with
Vision on at least 97% of fields; `parseClock("6:55") === 415`,
`parseClock("9:3") === 9`, `parseClock("655") === 415`, `parseShot("4:2") === 4`;
a field with inverted colours reads the same; `parseProbe` returns 1920x1080
for a landscape stream line and 1080x1920 for one rotated by 90°.

### Stage 2: game timeline (`feat/scoreboard-timeline`)

Files: `src/shared/scoreboardTimeline.ts` + test.

```ts
export function buildTimeline(samples: Sample[], options: { firstPeriod: number }): {
  plays: Play[];
  periods: { period: number; home: number; away: number }[]; // score at the end of each period
  final: { home: number; away: number };
  stateAt(video: number, t: number): { period: number; clock: number | null } | null;
};
export function draftClips(plays: Play[], options: { includeFreeThrows: boolean }): DraftClip[];
export function periodLabel(period: number, periods: "quarters" | "halves"): string;   // "Q3", "H2", "OT"
export function quarterValue(period: number | null, periods: "quarters" | "halves"): "Q1" | "Q2" | "Q3" | "Q4" | "OT" | null;
```

`QUARTERS = ["Q1","Q2","Q3","Q4","OT"] as const` moves to `src/shared/quarters.ts`
and `ClipCreator.tsx:484` uses it.

Done when: the real game gives final 73-70 and period scores 17-21, 37-29,
54-54, 73-70; every one of the 43 confirmed field goals appears as a non-FT
play within 2 s of its `t` with the same team and value; a synthetic game
with no shot clock gives `phase: null`; a synthetic NCAA game (30 s full,
20 s partial) tags a second chance; a synthetic game in halves labels `H2`.

### Stage 3: Read the scoreboard (`feat/scoreboard-reader`)

Main:
- `src/main/scoreboardStore.ts` + test (uses `new DatabaseSync(":memory:")` from
  `node:sqlite`, as `src/main/projectVideos.test.mts` does): `migrateScoreboard(db)` creates
  `scoreboard_layouts(project_id INTEGER PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE, layout TEXT NOT NULL)`
  and `scoreboard_readings(project_video_id INTEGER PRIMARY KEY REFERENCES project_videos(id) ON DELETE CASCADE, samples TEXT NOT NULL, read_at TEXT NOT NULL)`;
  `getLayout`, `saveLayout`, `getReadings(projectId)` (keyed by project video id), `saveReading`.
  Called from `setupDatabase` next to `migrateProjectVideos`. `resetDatabase` leaves them alone, as it does projects.
- `src/shared/scoreboardLayout.ts` + test: `layoutError(value): string | null`
  validates a layout from the renderer (boxes finite in 0..1 with positive size
  inside the frame; team names 1-40 chars; periods; firstPeriod 1-4; at most 400
  templates per field, label one digit, bitmap 216 numbers in 0..1).
- `src/main/main.ts` IPC. Each one checks `validProjectId`, and that the video
  belongs to the project through `getProjectVideos(projectId)` plus
  `allowedInputPath`:
  - `scoreboard-frame(projectId, projectVideoId, time)` → `{ dataUrl, width, height }`, a JPEG scaled to at most 1280 wide.
  - `scoreboard-crops(projectId, region, count)` → `{ width, height, frames: { video: number; t: number; data: Uint8Array }[] }`; `count` at most 32, spread evenly over the project's videos, one `-ss` ffmpeg per frame.
  - `scoreboard-read(projectId, projectVideoId, layout)` → `{ status: "done", samples } | { status: "cancelled" }`, throws `ERROR_SCOREBOARD_READ` on ffmpeg failure. One union crop of all boxes (padded 4 px), `fps=2,crop,format=gray`, `-f rawvideo pipe:1`; every frame read with Stage 1; progress on `scoreboard-progress` as `{ projectVideoId, percent }`. One read at a time; a second call throws `ERROR_SCOREBOARD_BUSY`. `scoreboard-cancel` kills it, `before-quit` kills it too, and nothing is stored on cancel.
  - `scoreboard-get(projectId)` → `{ layout, readings: Record<projectVideoId, Sample-shaped rows> }`; `scoreboard-save-layout(projectId, layout)`.
- `preload.ts` and `src/types/global.d.ts` get the matching methods and the
  progress listener.

Renderer: `src/renderer/components/ScoreboardReader.tsx` (+ CSS module), a
modal opened from an "Experimental · Read the scoreboard" button on
`GameBand`. Steps:
1. **Boxes**: a frame of the open video at the playhead; pick a field, drag a
   box; team names; quarters or halves; starting period.
2. **Teach**: the crop of the chosen frame with one input per drawn field;
   Next, Skip, Read now. A mismatch (`labelGlyphs` returns null) shows "That
   box shows N digits" next to the field.
3. **Read**: each video in turn with a progress bar and Cancel.
4. **Review**: final score and score after each period, the draft list with
   checkboxes (period, game clock, team, value, phase), "Include free
   throws", and "Cut N clips" which cuts them one by one with progress, then
   reloads the clips.
Strings in all 11 locales.

Done when: on the real game the flow ends with 43 to 47 draft field goals and
a final score of 73-70, and cutting three drafts creates three clips with the
right quarter and categories.

### Stage 4: period and game clock for hand-cut clips (`feat/scoreboard-quarter`)

`App.tsx` loads `scoreboard-get` for the open project and builds the timeline.
On mark-in, when `stateAt` returns a period for the active video and time, set
`currentQuarter` to its `quarterValue` (the coach can still change it before
cutting). Both default titles (`App.tsx:777-781`, `ClipCreator.tsx:237-242`)
use `formatDuration(clock)` in place of the video time when `stateAt` has a
clock. Pure lookup lives in Stage 2's `stateAt`; Stage 4 adds a test for the
title helper in `src/renderer/utils/`.

Done when: its unit tests pass and the app shows Q3 and the game clock in the
title when marking in during the third quarter of the real game.

## Executor decisions (settled here so the stages don't invent them)

- **Thresholds.** Tune against the fixture and record the final values in
  the module. (Built: glyphs keep their anti-aliasing, and the distance is
  one minus the best normalised correlation over the nine one-cell shifts.
  A glyph within 0.06 of a template counts as known; reading takes the
  nearest template up to 0.13.)
- **Teaching asks about unknown glyphs, not clusters.** (Changed while
  building.) Clustering either merged 6, 8 and 9 or split a rare digit into
  one-off clusters that were never asked about, and the real game then read
  9 as 0 on the clock and 3 as 8 on the shot clock. The frame with the most
  glyphs no template knows is asked next, until every sampled frame reads.
  On the real game that took 15 frames out of 40, and the readings matched
  Vision on 100% of game-clock and 99.96% of shot-clock samples.
- **Edges.** The coach leaves space around the digits, so anything that
  reaches an edge of a box is the video behind the bug or a border.
- **Separators.** Start from "height under 55% of the field's tallest glyph".
  If a colon reads as a digit on the fixture, add "or width under 40% of the
  median digit width". Keep whatever the fixture needs and test it.
- **Per field.** Every Stage 1 function works on one field's glyphs.
- **Box mapping is shared.** `src/shared/scoreboardLayout.ts` exports
  `unionRegion(boxes, frameWidth, frameHeight)` (pixel region, padded 4 px,
  even width and height, clamped to the frame) and `fieldBoxes(boxes, region,
  frameWidth, frameHeight)` (pixel `Box` per field inside the region). Main and
  the renderer both use them. It moves into Stage 1, with `sampleFilter(region)`
  in `scoreboardFrames.ts` taking a pixel region, and `normBoxError` checks a
  box from the renderer.
- **No clock.** Plays get `period: null` and `clock: null`, steps are never
  merged, and a `+2` is a basket. `Play.period` is `number | null`.
- **Possessions and runs.** `buildTimeline` also returns
  `possessions: { home: number; away: number }` (count of possessions with a
  known team, as the prototype counted them: a new one at each full reset,
  team from who scored, alternating otherwise) and `runs: { team, points,
  from: Play, to: Play }[]` for 7 or more unanswered points. The Review step
  shows points per possession and the runs. Without a shot clock, both are
  left out.
- **Draft clips.** `start = max(0, t - 9)`, `end = min(duration, t + 1.5)`,
  with `draftClips` taking the video durations. Title
  `"<period label> <game clock> <team> <2PT|3PT|FT>"`, for example
  `Q3 6:55 CDC/AAUBI 3PT`, without the clock part when there is none.
  Categories: team basket on every play, then the phase, then 3PT for threes;
  free throws get team basket and Free throws.
- **Category names** come from i18n at creation time and match an existing
  top-level category case-insensitively on the trimmed name. New ones take the
  next swatches from `CATEGORY_SWATCHES` in order, skipping colours already
  used in the project.
- **Cutting twice.** The Review hides a draft whose window overlaps an
  existing clip on the same video by more than half its length.
- **Stored samples** are an array of `[t, home, away, clock, shot]` per
  project video. The `video` index is recomputed on load from the recordings
  order.
- **Invalidation.** Saving a layout whose boxes, periods or templates changed
  deletes the project's readings. Team names alone don't.
- **When the layout is saved.** At "Read now" in the Teach step. Reopening
  with a layout goes to Review; videos without a reading show "Read N more
  videos", which reads them with the stored templates.
- **ffmpeg.** `scoreboard-frame` pipes `-f image2pipe -vcodec mjpeg`.
  `scoreboard-crops` validates its boxes with `normBoxError` from
  `scoreboardLayout.ts`. The read runs in a single slot like `conversion`;
  `before-quit` kills it the same way, and the handler wraps the work in
  `whileSenderLives` (`main.ts:2449`) so closing the window cancels it.
  Progress goes through `sendProgress` (`main.ts:2472`). The preload listener
  returns an unsubscribe function.
- **Errors.** `ERROR_SCOREBOARD_READ` and `ERROR_SCOREBOARD_BUSY` get
  messages in `src/renderer/utils/errors.ts` and all 11 locales.
- **Shared helpers.** `formatDuration` (`src/renderer/utils/format.ts:8`)
  already gives `6:55`, and only the renderer formats a game clock, so it is
  used as it is and Stage 2 has no formatter.
  `QUARTERS` replaces the copies at `ClipCreator.tsx:484` and
  `StatsDashboard.tsx:146` and `:384`.
- **Stage 4 wiring.** App holds the built timeline for the open project, and
  only calls `scoreboard-get` when the project has a layout (the call returns
  null fast otherwise). On mark-in it sets `currentQuarter` when
  `quarterValue` is not null and leaves it alone otherwise. `ClipCreator` gets
  a `gameClockAt(time: number): string | null` prop. Both titles go through
  `defaultClipTitle({ quarter, time, gameClock, categoryNames })` in
  `src/renderer/utils/clipTitle.ts`, with its test.
- **Fixtures.** 44 frames where Vision read all four fields: the 4 teaching
  frames are chosen greedily to cover the most digits per field, and 40 are
  spread evenly over the five videos. Team mapping: CDC/AAUBI is home (left
  of the bug), CN Natação is away. The crops live at
  `/private/tmp/claude-501/-Users-kauredo-code-personal-basketball-video-analyzer/3ee8731c-6dcf-49dd-a05c-737547c7a328/scratchpad/analysis/bugs/`;
  if that is gone, regenerate them from the five videos in
  `~/Movies/Basketball/CDC-AAUBI vs CN Natacao 2026-11-29/` with
  `ffmpeg -i <video> -vf fps=2,crop=820:110:550:970 <dir>/%05d.png`.

## Scope

In: the files above. Out: player detection, play-type labels, pan direction
(see the research doc), team fouls, and the session/share formats (readings
stay local).

## STOP conditions

- The fixture sources are missing.
- Stage 1 agreement under 90% after a reasonable attempt: stop and report the
  numbers instead of loosening the test.
- The real game's final score is not 73-70 in Stage 2.
- Any stage needs a new npm dependency.

## Maintenance

The timeline rules are FIBA-shaped with the values inferred. A league with no
shot clock still gets team and value tags. A bug that animates in and out
leaves gaps, which stabilising covers. Readings are keyed by project video id,
so a relink keeps them, and so does a playable copy, which goes through the
same relink (`main.ts:635-636`).

## Plan review

- Goldfish 2 asked for "Half court" to be dropped as beyond the
  recommendation. Kept: the prototype's report tags every basket with one of
  four phases, and without Half court a basket has no phase at all.
- Goldfish 2 noted "Second chance" overlaps the preset's "Offensive Rebound"
  child. Kept as its own top-level category: it is about the possession
  (after a partial shot-clock reset), and the preset is about the rebound.

## After the four stages

Running the screen on the real game showed two gaps, now two more PRs on the
same stack:

- [#136](https://github.com/kauredo/basketball-video-analyzer/pull/136): the
  box step zooms to 2× or 4×. At 1× on a laptop the home score was about 20 px
  tall, which made the boxes fiddly to draw.
- [#137](https://github.com/kauredo/basketball-video-analyzer/pull/137): each
  draft in the review list can be watched before it is cut.

All six merged on 2026-12-01 and shipped in 1.19.0.

## The two follow-ups, checked on 2026-12-02 and not built

**Reading off the main thread.** Measured in the packaged app on the CDC
game: five videos, 10,775 samples, a cheap IPC call every 50 ms during the
read. 1.19.0, matching on main: 42.6 s, IPC wait p95 1 ms, max 10 ms. A
`worker_threads` build: 41.9 s, p95 1 ms, max 2 ms, and the same samples.
ffmpeg decoding sets the pace, and matching runs between stdout chunks in
slices too short to hold anything up. The worker build is on the local branch
`perf/scoreboard-worker` (it loads from `app.asar` fine). Revisit only if a
slow machine shows main blocked during a read.

**Second chances from putbacks.** The bug can't show them. Of the six
putbacks and offensive-rebound scores the video review found in the CDC game
(`fg-reviewed.json` ids 4, 6, 14, 40, 42, 45), only id 14 has a shot-clock
reset before it, and the reader tags that one Second chance. The other five
came with more than 14 s on the shot clock, and FIBA resets it to 14 only
when it is lower, so the clock runs straight through the rebound (id 4: 22,
21, 20 down to 17 at the basket). Telling those apart takes the video, which
`docs/auto-tagging-research.md` already ruled out for the app.
