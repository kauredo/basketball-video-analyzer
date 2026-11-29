# Plan 049: Rebrand the desktop app to the approved canvas, in seven stacked PRs

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report, do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**:
> `git diff --stat 12c8166..HEAD -- src/renderer src/main/database.ts src/shared/scoutingReport.ts src/shared/scoutingReport.test.mts src/i18n/locales assets scripts/lint-locales.mjs`
> This plan is one plan shipped as seven stacked PRs. Before Stage 1 the command
> must print nothing. Before each later stage, run it against the previous
> stage's branch tip instead of `12c8166` (`git diff --stat <stage N-1 branch>..HEAD -- ...`)
> and expect nothing. If `main` moved past `12c8166` and touched any of these
> paths, compare the "Current state" excerpts below against the live code; on
> a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: L (seven PRs; Stages 3 and 7 are the largest)
- **Risk**: MED (renderer-wide restyle, 11 locales; one seed change in `database.ts`; no schema, no IPC)
- **Depends on**: none. Stages depend on each other bottom-up: 1 ← 2 ← 3 ← 4 ← 5 ← 6 ← 7.
- **Owner calls made after review (binding)**: pad the macOS icon to Apple's icon grid (~824/1024 content);
  the Select Project scrim follows the Final board; build the read-only "Whole game" overview strip;
  keep every feature.
- **Repo**: `app` (`kauredo/basketball-video-analyzer`)
- **Category**: direction
- **Planned at**: commit `12c8166` (main, release 1.17.0), 2026-11-28
- **Design spec**: canvas https://claude.ai/artifact/Bc3Q2xrvhBm6N2ctGR1Mn5, source files in
  `../marketing/rebrand-canvas/` (paths in this plan are relative to `app/` unless they start with `../`)

## Why this matters

The owner approved a full rebrand on 2026-11-28: a new mark (a backboard that
is also a video screen), rust on paper and orange on ink in place of the teal
accent and the plum graphite grounds, Plex type, and three redrawn screens
(main workspace, Select Project, Present mode) that went through four rounds
of blind critique. The desktop app still ships the old identity: teal
`#0b7972`, a basketball line mark, an accent that colours every primary
button, filled category chips that borrow data colour for decoration, and a
status called "Cut" that clashes with "cut a clip". This plan builds what the
canvas settled, nothing more, and it may not remove a single shipped feature
of any age. The ledger also says "everything else is restyled with the same
system", so the last stage carries the System board's components and motion
to the screens the canvas did not draw. Seven stacked PRs keep each review
small and each stage green on its own.

## Precondition (check before Step 0)

1. You work in the worktree `/Users/kauredo/code/personal/basketball-video-analyzer/app-rebrand`
   (a worktree of the `app` repo; the parent folder has no `.git`):
   `git rev-parse --show-toplevel` prints that path. Branches are prefixed
   `01-` to `07-` (see "Git workflow"). The plan files (this file and the
   `plans/README.md` row) are committed by the orchestrator as the first
   commit of Stage 1; do not commit or edit them yourself except the Status
   cell at the very end. Every relative path in this plan (`src/…`,
   `../marketing/…`) resolves from that worktree the same way it does from
   `app/`, because the worktree sits next to `app/`.
2. `gh stack --help` prints usage (the `github/gh-stack` extension, v0.1.1 was
   used when planning). If it is missing, STOP and report: the stack is the
   delivery shape the owner asked for.
3. The design sources exist:
   `ls ../marketing/rebrand-canvas/{LEDGER.md,PRODUCTION.md,BRIEF.md} ../marketing/rebrand-canvas/boards/{Final-Workspace-Dark,Final-Workspace-Light,Final-Select-Project,Final-Present,System}.dc.html ../marketing/brand-package/icons/app-1024.png`
   lists every file. Read `LEDGER.md` and `PRODUCTION.md` in full before
   Stage 1, and open the four PNGs in `../marketing/rebrand-canvas/final-renders/`.
   The boards are static HTML mocks: translate them into the app's React
   components and CSS Modules. Never paste mock markup or its inline styles.
4. Tools on this Mac (checked while planning, re-check):
   `which iconutil sips magick rsvg-convert ffmpeg sqlite3` prints a path for
   each. `png2icons`, `icotool` and `inkscape` are **not** installed; this plan
   does not need them.

## Current state (at `12c8166`)

### Files in play

- `src/renderer/styles/variables.css` (254 lines): all theme tokens. Dark is
  `:root, [data-theme="dark"]` (lines 2-185), light is `[data-theme="light"]`
  (lines 188-242), a global reduced-motion block (244-253).
- `src/renderer/index.tsx:6-11`: self-hosted fonts through fontsource, already
  in `package.json` (`@fontsource-variable/space-grotesk`, `@fontsource-variable/ibm-plex-sans`, `@fontsource/ibm-plex-mono`).
- `src/renderer/index.html`: the first-paint `body` rule (font, background).
- `src/renderer/components/Mark.tsx` (31 lines): the old ball mark, used once (`App.tsx:830`).
- `assets/icon.png` (512 px RGB), `assets/icon.icns`, `assets/icon.ico` (16 and 32 px only);
  `forge.config.js:52` sets `icon: "./assets/icon"`.
- `src/renderer/App.tsx` (1358 lines): header, layout presets, game picker,
  panels, resize handles, mark state, modals, ProjectSelector wiring.
- `src/renderer/components/VideoPlayer.tsx` (1445 lines): empty-video
  placeholder, scrub bar, transport, drawings-replay menu, draw toggle,
  contextual hints, mark row.
- `src/renderer/components/Timeline.tsx` (605 lines): the bottom clip list and the visual timeline.
- `src/renderer/components/ClipLibrary.tsx` (989 lines), `ClipFilterBar.tsx` (417),
  `ClipTable.tsx` (529): the side panel.
- `src/renderer/components/ContextualHint.tsx` (51): dismissible hint band.
- `src/renderer/components/TelestrationLayer.tsx` (619): the drawing toolbar.
  The draw **toggle** is in `VideoPlayer.tsx:1358-1369`, not here. This plan
  only touches `Telestration.module.css` (Stage 1 token fixes).
- `src/renderer/components/ProjectSelector.tsx` (405), `YouTubeImport.tsx`.
- `src/renderer/components/PresentMode.tsx` (213) and `styles/PresentMode.module.css` (170).
- `src/renderer/components/CategoryManager.tsx` (901): swatch presets.
- `src/main/database.ts:825-923`: `insertDefaultCategories`, the seeded "Basketball" preset.
- `src/i18n/locales/{en,pt,es,fr,de,it,sl,sr,lt,tr,el}.json`: 672 keys each; `npm run lint:locales` enforces parity.
- Tests: `npm test` runs `src/main/*.test.mts src/shared/*.test.mts src/renderer/utils/*.test.mts scripts/*.test.mts`
  with Node's type stripping; **469 pass** at `12c8166`.

### Stage 1 inputs

**Tokens.** `variables.css:6-15` (dark):

```css
--color-primary: #0b7972;
--color-primary-dark: #075450;
--color-accent-on-dark: #3ed0c2;
--color-accent-ink: #3ed0c2; /* 7.66:1 on --bg-quaternary */
```

`variables.css:63-88` (dark grounds and text, the plum graphite):
`--bg-main/--bg-primary: #151319; --bg-secondary: #1c1a21; --bg-tertiary: #232028; --bg-quaternary: #2a2733; --bg-overlay: rgba(0,0,0,.75); --border-color: #2c2834; --border-color-light: #443e51; --border-color-hover: #56506a; --text-primary: #ede9f2; --text-secondary: #a79fb4; --text-tertiary: #9a93ab; --text-muted: #756d83`.
`variables.css:52` `--track: #7a7386`. `variables.css:176` `--focus-ring-color: var(--color-accent-on-dark)`.
Light (`188-242`): `--focus-ring-color: var(--color-primary)`, `--color-accent-ink: #075450`,
grounds `#ffffff #f5f5f5 #eeeeee #e0e0e0`, `--bg-overlay: rgba(255,255,255,.95)`, text `#212121 #616161 #5f5f5f #9e9e9e`.
Sizes (`108-113`): `--font-size-2xs .7rem` … `--font-size-xl 1.5rem`. `--button-height: 36px`, `--input-height: 36px` (158-159).
`--transition-fast: 0.2s` (127). Radii are already 1px, shadows already `none`.

**How the accent is used today.** `var(--color-primary)` appears 120 times in 27
files: it fills every primary button, toggle, progress fill and checkbox.
`var(--color-accent-ink)` (28 uses) colours active tabs, selected rows, the
layout preset underline. `var(--text-white)` (71 uses) is the label on those
fills. A rule-level scan found **40 rules** that set
`background: var(--color-primary…)` together with `color: var(--text-white)`:

```
AnnotationTimingControl:57 .toggleOn:hover · App:586 .updateProgress · App:693 .selectVideoBtn · App:703 .getStartedBtn
CategoryManager:156 .editBtn:hover · :403 .createCategoryBtn · :616 .addSubBtn · :686 .createSubcategoryBtn · :719 .saveBtn
ClipCreator:156 .createClipBtn · :233 .quarterBtnActive · :289 .playerBtnActive · :354 .selectAllBtn:hover:not(:disabled)
ClipLibrary:457 .exportBtn · :616 .playBtn · :810 .viewToggleActive · ConfirmDialog:113 .confirmButton · FeedbackModal:175 .submitBtn
InstructionsModal:94 .stepNumber · :143 .getStartedBtn · PlayerManager:51 .addBtn · ProjectSelector:243 .projectIcon
ShareProjectModal:204 .primaryButton · StatsDashboard:535 .detailPrimary · Telestration:107 .toolBtnActive · :113 .toolBtnActive:hover
Telestration:183 .saveBtn:hover · :189 .resumeBtn · :198 .resumeBtn:hover · VideoPlayer:123 .annotationMarker · :304 .markInBtn
VideoPlayer:309 .markOutBtn · :442 .drawButtonActive · :448 .drawButtonActive:hover · :513 .activeSpeed · :540 .locateButton
VideoPlayer:669 .timeSearchButton · YouTubeImport:54 .downloadBtn · common:21 .buttonPrimary · common:110 .input.editing
```
(file names are `src/renderer/styles/<Name>.module.css`). Rules whose label
colour comes from a **different** rule than the fill, so a search-and-replace
misses them: `PresentMode.module.css:153 .playBtn` and `:164 .toggleActive`
(label from `.controlBtn`, line 124), `ClipFilterBar.module.css:154 .categoryRowChecked .checkBox`
with its `.tick` (line 160), `Telestration.module.css:155 .widthBtnActive` with
`.widthBtnActive .widthDot` (line 175), `ShareProjectModal.module.css:107`
checked radio, and `VideoPlayer.module.css:165-168 .annotationTiming`
(`background: var(--color-primary-dark)`), whose label colour comes from the
shared rule `.annotationDelete, .annotationTiming` at `:145-159`
(`color: var(--text-white)`): after the token change that is white on
`#E5DFD1` in dark. Separately (not among the 40 rules above, which all have
a live label colour), the scan turned up two dead rules that paint
`--color-primary`: `App.module.css:779 .stepNumber` plus its child rule
`.stepNumber p` at `:791` (App.tsx never uses the class; InstructionsModal
has its own module) and `ClipLibrary.module.css:98 .categoryFilter.selected`
(ClipLibrary.tsx has no `categoryFilter`).

**Over-video and backdrop surfaces.** `var(--bg-overlay)` is a modal backdrop in
`App.module.css:362 .modal`, `:721 .instructionsOverlay`, `ShortcutsModal:9`,
`ShareProjectModal:6`, `ProjectSelector:9`, `ConfirmDialog:9`, `InstructionsModal:9`,
but it is **not** a backdrop in `VideoPlayer.module.css:45 .videoControls`
(transport band), `Telestration.module.css:36 .toolbar` and
`ClipLibrary.module.css:188 .clipDuration` (thumbnail badge). `var(--bg-main)`
paints the video areas (`App.module.css:11,49,59`, `VideoPlayer.module.css:7,20`)
and is a stroke in `StatsDashboard.tsx:663,690`.
`--color-accent-on-dark` has three uses: `variables.css:176`, `PresentMode.module.css:4` (focus ring) and `:87` (`.counter`).

**Raw teal outside `variables.css`:**

- `src/renderer/components/StatsDashboard.tsx:39` `const PRIMARY = "#0b7972";`, used at `:231-237` as the court-map colour of an uncategorised dot.
- `src/shared/scoutingReport.ts:44` `safeColor` falls back to `"#0b7972"` for a non-hex colour; `src/shared/scoutingReport.test.mts:30` asserts `/width:50%;background:#0b7972/` (that bar is the fallback case).
- `src/main/sessionData.test.mts:290` uses `"#0B7972"` as an arbitrary category colour in a fixture. Leave it: it is test data, not UI.

No CSS module contains a six-digit hex today (they use tokens and `rgba()`),
so after Stage 1 the teal and plum values live nowhere.

**Fonts.** `index.tsx:9-11` imports `@fontsource/ibm-plex-mono/latin-400.css`,
`latin-500.css`, `latin-600.css`: the **latin subset only**. Plex Mono also
ships `latin-ext` (needed for š, č, ž, ğ, ı, ą in sl, sr, lt, tr micro-labels)
but has **no Greek** subset; Plex Sans has Greek. Tokens at `variables.css:182-184`:
`--font-display: "Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif; --font-body: "IBM Plex Sans Variable", …; --font-mono: "IBM Plex Mono", "Monaco", "Menlo", "Ubuntu Mono", monospace;`.

**Mark.** `Mark.tsx` draws a basketball in strokes (`viewBox 0 0 64 64`, `stroke="currentColor"`), default size 22. `App.tsx:829-831`:
`<h1 className={styles.title}><Mark /> {t("app.title")}</h1>`.

**Icons.** `file assets/icon.*` → `icon.png` 512x512 RGB, `icon.ico` "3 icons, 16x16 … 32x32",
`icon.icns` 206928 bytes. The packaged app copies the icns to
`out/BasketballVideoAnalyzer-darwin-arm64/BasketballVideoAnalyzer.app/Contents/Resources/electron.icns`.
Brand package PNGs: `../marketing/brand-package/icons/app-{32,48,64,128,256,512,1024}.png`
(RGBA, the full mark on a rounded ink square with the orange playhead) and the
small-size cut `favicon-16.png`, `favicon-24.png`.

### Stage 2 inputs

`src/main/database.ts:832-848` re-colours seeded preset rows that still hold
the previous default (a Material palette) to the September palette, matched by
`upper(color) = ?` so a coach's own recolour survives:

```ts
const repalette: Array<[string, string, string]> = [
  ["Offense", "#FF5722", "#B15F43"],
  ["Pick & Roll", "#FF7043", "#A94EBC"],
  // … 15 rows, [name, oldColor, newColor]
];
const repaletteStmt = db.prepare(`
  UPDATE category_presets SET color = ?
  WHERE preset_name = 'Basketball' AND category_name = ? AND upper(color) = ?
`);
```

`database.ts:874-899` seeds the preset (`{ name, color, description, parent, order }`)
with the September palette (Offense `#B15F43` … Special Plays `#8F8F14`). New
projects get categories only when the coach loads a preset in Settings
(`CategoryManager.tsx:285`); existing projects keep their own colours in the
`categories` table, which nothing here touches.

`CategoryManager.tsx:20-44`: `DEFAULT_CATEGORY_COLOR = "#7F7F7F"` (stays) and
`colorPresets: Array<{ hex: string; name: string }>` with the 15 September
hexes and names ("Terracotta", "Violet", …). The same `DEFAULT_CATEGORY_COLOR`
is in `Timeline.tsx:34`. `CategoryManager.tsx:567` prints `↳ ` before a
subcategory in the manager's tree.

Status: `src/renderer/utils/constants.ts:9`
`export const CLIP_STATUSES: ClipStatus[] = ["keep", "cut", "review"];` and
`statusLabelKey` (12-13) builds `app.clips.table.status<Value>`. `en.json:307-309`:
`"statusKeep": "Keep", "statusCut": "Cut", "statusReview": "Review"`. The other
ten values of `statusCut` today: de "Verwerfen", el "Απόρριψη", es "Descartar",
fr "Écarter", it "Scarta", lt "Atmesti", pt "Cortar", sl "Zavrzi", sr "Odbaci",
tr "Çıkar". The stored value stays `"cut"` (`src/main/database.ts:120`,
`src/main/sessionData.ts:304`, `src/shared/shareReview.ts:15`).

Category labels today are **filled chips** (category colour behind text,
`inkOn` picks black or white), name only, no parent:
`ClipLibrary.tsx:849-858` (cards), `ClipTable.tsx:388-398` (table),
`Timeline.tsx:270-304` (bottom list; a child gets `<span className={styles.chipSub}>└ {category.name}</span>` at `:298`),
`ClipFilterBar.tsx:358-373` (the removable category chip). Tree views that
keep `└`: `Timeline.tsx:399` (category `<select>`), `Timeline.tsx:529` (lanes),
`ClipCreator.tsx:627` (category picker), `StatsDashboard.module.css:352` (legend),
and CategoryManager (`↳` today). `src/renderer/utils/clipFilters.ts` already
holds the category-tree helpers (`CategoryNode {id, name, color, children?}`,
`findCategory`, `categoryFamily`) and has `clipFilters.test.mts`.

### Stage 3 inputs

Header, `App.tsx:828-927`: title (829-831); Layout group (832-854) whose
buttons render `<PresetDiagram id={id} />` (declared at `App.tsx:69-90`) plus
the name and an edited dot; actions: Select Project, the two panel icon toggles
(865-900), Stats, Settings, `?`. Game picker `App.tsx:932-951` (label, native
select, "Add game" button). Resize handles: bottom `App.tsx:989-995`
(`<div className={styles.resizeHandle} onMouseDown={startBottomResize} title={t("app.buttons.resizeTimeline")} />`),
side `App.tsx:1025-1031`. `App` owns `markInTime` / `markOutTime`
(`App.tsx:107`, handlers `710-732`) and passes them to `VideoPlayer` (962-963)
but **not** to `Timeline` (998-1007).

VideoPlayer:

- Empty-video placeholder `VideoPlayer.tsx:817-852`. The shipped bug, line 845:
  ```tsx
  <kbd>←</kbd> / <kbd>→</kbd> - {t("app.video.previousNextFrame")}   // "Step one frame"
  ```
  The real behaviour (`VideoPlayer.tsx:534-556`, and the shortcut tooltips in
  en.json): ←/→ skip 5 s, Shift+←/→ step one frame, Alt 30 s, Ctrl/Cmd 1 min.
- Scrub bar `933-1073`: an 8px track (`.progressTrack`, `VideoPlayer.module.css:64-76`),
  `.progressFill` in `--color-primary`, a marked region drawn **only when both
  marks exist** (`944-956`), Mark In / Mark Out flags as 4px bars (`966-985`),
  saved-drawing pins above the track (`.annotationMarker`, top -22px).
- Transport `1075-1370`: play; three skip buttons each with an icon and
  `<span className={styles.skipText}>1m</span>` (1086-1117, mirrored 1139-1170);
  two icon-only frame buttons (1119-1137); `timeDisplay` (1172-1174); jump to
  time (1176-1216); volume (1218-1256); speed with a gauge icon (1258-1295); the
  drawings-replay menu button (1297-1356) whose label is `replayLabel`
  (`205-207`: `"4s"` or "Off") behind a clapperboard icon; the draw toggle,
  pencil icon only (1358-1369).
- Hints `1372-1389`: two `ContextualHint`s, `first-video` (`app.hints.markKeys`)
  and `first-mark-out` (`app.hints.markOutNext`).
- Mark row `1391-1437`: Mark In button with `faLocationPin` and
  `{t("app.video.markIn")} ({key})`; readout `Mark In: --:--  Mark Out: --:--  Duration: --:--`;
  Mark Out button with the same pin icon; Clear Marks with `faTrash`. Duration
  shows only when both marks exist (`getMarkedDuration`, 810-815).

Timeline (`Timeline.tsx`): props at `42-51` (no marks). Bottom-list controls
`358-428` (search placeholder `t("app.timeline.search")` = "Search clips...",
category select, List width segmented). Panel header `468-494`: an info line
`Duration: … Current Time: …` (469-476) and a 1-10 zoom slider (478-493,
`zoomLevel` state at `73`). Ruler `500-511` (11 × zoom marks at even
fractions). Lanes built by `organizeCategories` (`143-175`): a lane exists
only when that category has its **own** clips, count is exact matches
(`532-534`). Playhead handle in `--color-danger` (`Timeline.module.css:593`).
Footer legend `582-599`: "Legend:", a **red** "Selected clip" swatch
(`style={{ backgroundColor: "var(--color-danger)" }}`), "Current position".

Clip Library: header `ClipLibrary.tsx:552-565` (film icon + "Clip Library",
project name, `t("app.clips.clipsSummary", { count })` = "10 clips"); view
toggle, Present, Open Clips Folder, Share project, Export menu (566-703).
Cards `792-950`: thumbnail with duration badge, title (inline edit), filled
category chips, notes (inline edit), metadata `906-915` (calendar icon +
created date, clock + start-end), actions Jump/Play/Delete (919+). The filter
summary "10 of 10 · 4:52" renders in `ClipFilterBar.tsx:407-412` from
`summarize(shownClips, clips.length)` (`:124`). Search placeholder
`ClipFilterBar.tsx:189,193` = `t("app.library.searchPlaceholder")` = "Search clips...".
Table status is a native `<select>` (`ClipTable.tsx:478-498`), cards show no
status. `handleUpdateClip(id, updates)` at `ClipLibrary.tsx:259-269` is the one
write path (also passed to ClipTable at `:755`).

`react-i18next` `<Trans>` is not used anywhere yet; i18n sets
`interpolation.escapeValue: false` (`src/i18n/index.ts:46`).
`src/renderer/hooks/useDismissableMenu.ts` closes a popover on outside click
or Escape (`useDismissableMenu(isOpen, onDismiss, insideRefs)`).

### Stage 4 inputs

`Timeline.tsx:73` `const [zoomLevel, setZoomLevel] = useState(1);`, slider
`min="1" max="10" step="0.1"` (480-490), `timelineWidth = ${zoomLevel*100}%`
(140), ruler labels at `i / (10 * zoomLevel)` fractions (501-510). The track
label column is sticky, `width: 160px` at `12c8166` (`Timeline.module.css:779-784`
`.trackLabelSticky`); Stage 3 makes it `var(--lane-label)` = 176px and aligns
the ruler with the lanes.
The video in the fixture is 1:25:39 (5139 s). At zoom 1 and a ~780px track, a
15 s play is about 2px wide; the slider's 10x makes it about 23px. The ledger
needs ~70px, so this stage must raise the zoom ceiling.

### Stage 5 inputs

`ProjectSelector.tsx` (read it whole). Header `206-219` (film icon +
`t("app.projects.selectProject")`, which is also the header button label at
`App.tsx:860,863`); create / open shared `229-244`; `<YouTubeImport>` `269-271`
(its button text `app.projects.youtubeDownload` = "Download"); list `273-390`;
"Video missing" badge `307-315` with no action; meta `325-336` (first row
"Last project opened: …", others "Last opened: …", then "Created: …"); rename
pencil and trash `338-363`; rename form `365-384`; empty state `392-398`.
Missing paths are checked against `project.video_path` (`125-135`).

The locate flow **is** reachable from the selector: `App.tsx:668-703`
`handleSelectProject(project)` checks the last active recording, and when it is
missing calls `locateRecording(videoPathToUse)` (`App.tsx:491-504`), whose
second parameter `ask` (default `true`) skips the "Would you like to locate
it?" confirm when `false`.

### Stage 6 inputs

`PresentMode.tsx` (read it whole): close button top-right (123-130), video
full-bleed (132-142), a gradient overlay with counter (accent colour), title,
pill category chips (144-164), round controls prev / play / next / an
auto-advance toggle drawn as a repeat icon with `aria-pressed` (166-208).
Keyboard: Esc, Space, ←/→ (85-107). Controls never hide. CSS in
`PresentMode.module.css:1-170` (rgba fills, `--color-primary` play button).

### Repo conventions to match

- Pure logic in its own module with a `.test.mts` next to it. Pattern:
  `src/renderer/utils/projectPlayback.test.mts` (`import assert from "node:assert/strict"; import { test } from "node:test"; import { … } from "./projectPlayback.ts";`
  note the `.ts` extension in tests only). A tested module may import other
  modules **only** with `import type`: Node's type stripping keeps plain
  imports, and the app's extension-less paths do not resolve under `node --test`.
- Tokens only in CSS Modules, never raw hex. `:focus-visible` with the focus
  ring on every interactive element; `aria-label` on icon-only buttons.
- Every UI string in all 11 locales; machine translations for the nine
  non-en/pt files, matching each file's register (pt is informal European
  "tu": "Prime", "Clica"); keep every `{{placeholder}}` and every `<key>` tag.
  `scripts/lint-locales.mjs` rejects `!`, dashes joining clauses, lost full
  stops, and placeholder mismatches.
- `rm` is aliased to interactive: use `command rm`. Copy with `/bin/cp -f`.

## Target design (from the canvas)

Everything here is quoted from `LEDGER.md`, `PRODUCTION.md`, `BRIEF.md` and
`boards/System.dc.html`. Where they disagree, the **later ledger entry wins**
(see "Spec conflicts, resolved" at the end of this section).

### Rules that bind every stage

- "Paper and ink carry the name. Orange marks pause or playback." Rust
  `#AD430D` is the accent on paper (white text on it, 5.86:1); orange
  `#FF964F` is the accent on ink (ink text on it, 8.20:1; **never white on orange**).
- "One accent, one job: in the app the accent marks the clip being cut
  (marked region, Mark In, Mark Out, Duration, Create clip); nothing decorative gets it."
- Primary buttons are **paper on dark, ink on light** (System "Primary").
- "Category colour is data; the UI never borrows it." In the workspace a
  category is an 8px square plus the name in the UI's text colour; the colour
  never fills behind text. Present mode's chip is the one filled exception.
- Hairlines: 1px rules, no cards, no shadows, radii ≤ 1px (already true in tokens).
- "Red only for what destroys; 'Clear Marks (Esc)' stays muted."
- Focus: 2px solid `--text`, offset 2.
- Motion: `--ease: cubic-bezier(.2,.8,.2,1)`, 120 ms hover/press, 200 ms popovers
  and modals, 240 ms panels and toasts; everything honours
  `prefers-reduced-motion` (the global block at `variables.css:244-253` already
  collapses transitions; keep it).

### App tokens (System board, "App tokens")

| Role (System name) | Dark (default) | Light |
|---|---|---|
| surround (video well, thumbnails) | `#12100D` | `#1B1813` (the well stays ink) |
| ground | `#1B1813` | `#F6F2EA` |
| raised (row hover, popovers, modals) | `#23201A` | `#EDE7DB` |
| raised-2 (selected row/segment, control hover) | `#2C2821` | `#E5DFD1` |
| hair (hairlines, input borders) | `#37322A` | `#DED5C4` |
| rule (strong rule, keycap box, scrub track) | `#4A443A` | `#BFB39C` |
| text | `#F6F2EA` | `#1B1813` |
| text-2 | `#BFB39C` | `#5C5648` |
| muted / meta (micro-labels, placeholders, counts) | `#A39880` | muted `#8B8272` (non-text only), meta = text-2 `#5C5648` |
| accent | `#FF964F` | `#AD430D` |
| accent hover | `#FFAD73` | `#8E360A` |
| on-accent | `#1B1813` | `#FFFFFF` |
| primary-bg (primary button) | `#F6F2EA`, hover `#E5DFD1` | `#1B1813`, hover `#3B372E` |
| danger text | `#EF9A9A` | `#B3261E` |
| danger fill (white label) | `#D32F2F` | `#D32F2F` |
| scrim | `#000` at 60% | ink at 45% |

Light selected rows: raised-2 fill plus a 2px ink rule on the left; the accent stays off selection.

### Type (System "App scale")

IBM Plex Sans for the interface; IBM Plex Mono for every number, keycap,
timecode and micro-label; Space Grotesk only for the project title, panel
headings and modal titles. "Space Grotesk has no Greek. In Greek, headings fall
back to Plex Sans 600 at the same size."

| Role | Face, weight | Size / line |
|---|---|---|
| Modal title | Space Grotesk 700 | 20-22 / 28 |
| Project title, panel heading | Space Grotesk 700 | 18 / 24 |
| Clip title | Plex Sans 600 | 14 / 20 |
| Body, controls | Plex Sans 400, 500 | 13 / 18 |
| Small (inputs, selects, segments) | Plex Sans 400 | 12 / 16 |
| Timecode (transport) | Plex Mono 500 | 20 / 24 |
| Data, readouts | Plex Mono 400, 500 | 12 / 16 |
| Micro-label ("Layout", "List width", "10 of 10 · 4:52") | Plex Mono 400 | 11 / 14 |
| Keycap | Plex Mono 400 | 11 / 18, 1px rule box, padding 0 5 |

### Mark (BRIEF, brand package)

Full mark, `viewBox="0 0 100 100"`, `fill="currentColor"`, `fill-rule="evenodd"`:

```
M14,13h72c5.33333,0 8,2.66667 8,8v37c0,4.66667 -2.33333,7 -7,7l-12.90011,0c-4.18828,7.02241 -8.28879,13.5112 -9.09989,20c-9.33333,4 -19.33333,4 -30,0c-1.58408,-7.12837 -5.05015,-13.62942 -8.9076,-20h-13.0924c-4.66667,0 -7,-2.33333 -7,-7v-37c0,-5.33333 2.66667,-8 8,-8zM87,20h-74v25.5l45.45963,0c1.00642,-2.63137 3.55518,-4.5 6.54037,-4.5c3.86599,0 7,3.13401 7,7c0,3.86599 -3.13401,7 -7,7c-2.9852,0 -5.53395,-1.86863 -6.54037,-4.5l-45.45963,0v8.5h74zM39,73l4.44444,-8h-10.66667zM61,73l6.22222,-8h-10.66667zM50,85l9,-7l-9,-10l-9,10z
```

Small-size cut for 24px and below (System: "At 16 and 24 px use the
small-size cut"; PRODUCTION Finish: "Thin net strokes of the mark at 24px in
the app header; use the small-size cut"), from `../marketing/brand-package/icons/favicon.svg`,
`viewBox="0 0 16 16"`, all in `currentColor` inside the app:
`<path fill-rule="evenodd" d="M1 2h14v9h-3l-2 3H6l-2-3H1zM3 4v5h10V4zM6 11l2 2 2-2z"/><rect x="3" y="6" width="7" height="2"/><circle cx="10" cy="7" r="1.65"/>`.
The Final workspace board draws the header mark at **30px**, full cut, in `--text`.

### Category palette (LEDGER, approved 2026-11-28; supersedes BRIEF's list and the ledger's earlier "#0B7972" line)

| Category | Hex | Swatch name |
|---|---|---|
| Offense | `#9947A0` | Plum |
| └ Pick & Roll | `#DF5D9F` | Pink |
| └ Isolation | `#B477AC` | Orchid |
| └ Fast Break | `#776CD0` | Violet |
| └ Post Up | `#945665` | Mauve |
| Defense | `#148EF1` | Blue |
| └ Man-to-Man | `#3593C9` | Steel blue |
| └ Zone Defense | `#656392` | Slate |
| └ Press | `#0B7E8C` | Teal |
| Transition | `#1E5CF5` | Royal blue |
| Rebounding | `#73972B` | Leaf |
| └ Offensive Rebound | `#489A7B` | Sea green |
| └ Defensive Rebound | `#5C6F35` | Olive |
| Turnovers | `#E05E6B` | Coral |
| Special Plays | `#9D810C` | Ochre |
| Uncategorised | `#7F7F7F` (unchanged) | |

"New projects only; existing projects keep their colours." (Press `#0B7E8C`
is a category colour, data; it is not the retired UI teal `#0B7972`.)

### Workspace (Final-Workspace-Dark / Light, LEDGER rounds 1-4)

Read `final-renders/Final-Workspace-Dark.png` and `-Light.png`. Top to bottom:

1. **Header, 60px** (the existing `--header-height` token, `variables.css:153`, `App.module.css:467`): 30px mark + project title (Space Grotesk 700 18) when a
   project is open, else "Basketball Video Analyzer". Then the Layout group:
   micro-label "Layout" (Plex Mono 11, text-2) and a 1px × 18px rule, then
   text-only "Tag" "Study" "Scout" buttons the full header height; the selected
   one is 600 weight in `--text` with a 2px `--text` bottom border; others
   text-2. Edited: a 5px dot in text-2; `aria-label` "Tag (edited)…" unchanged.
   No layout diagrams. Right side: Select Project (folder icon + label), a
   hairline divider, the two panel icon toggles, a divider, Stats, Settings, `?`.
2. **Game recording band, 36px**: micro-label "Game recording", the select
   borderless in Plex Mono 13 with a chevron, "+ Add game" text button at the right.
3. **Video well**: surround colour in both themes, picture centred.
4. **Scrub bar**: 2px track in `--rule`, played part in `--muted`, a 12px round
   playhead in `--text`; Mark In drawn as a `[` bracket in the accent at In; the
   marked region from In to the playhead (to Out once marked) as accent at 22%
   with a solid accent rule at In. Saved drawings as small diamonds under the
   track; hover shows the time and "Remove saved drawing" (existing behaviour).
5. **Transport**: play/pause; text buttons "−1m −30s −5s −1f" then "+1f +5s
   +30s +1m" (U+2212 minus); under every control a keycap 4px below
   (`Space`, `⌘←`, `⌥←`, `←`, `⇧←`, `⇧→`, `→`, `⌥→`, `⌘→` on macOS); timecode
   "36:20" Plex Mono 500 20 with "/ 1:25:39" in muted; jump-to-time as an
   underline input; volume icon; "1x" text; a hairline select button
   "Drawings on screen: 4s ▾" (value in Plex Mono, `--text`); a labelled
   "Draw" button with a marker-stroke icon.
6. **Mark band, 48px**: Mark In (Z) as an accent **outline** button with a `[`
   icon; readout `Mark In: 36:02   Duration: 0:18` (labels in meta, values in
   the accent, Plex Mono 12, `role="status"`); hint "Press [M] where the play
   ends." (keycap box around M); Mark Out (M) as an accent **fill** button with
   a `]` icon; "Clear Marks (Esc)" as a text button in text-2 (no icon, no red).
   Idle shows the hint "Press [Z] to mark the start of a clip, M to mark the
   end." in place of the readout. After M: `Mark In · Mark Out · Duration`.
   No quarter row here (R3-a6).
7. **Bottom panel**: a resize grip centred on its top hairline (32×7, raised-2,
   1px rule, three 3×1 lines). List column (left): row 1 search "Filter this
   list" + "All Categories" select; row 2 micro-label "List width" + Narrow / Wide
   / Full; then the list (`#`, Time, Title; Status at Wide/Full shows glyph +
   word). Timeline column: header with zoom control and a hairline "Legend"
   button (`aria-label` "Timeline legend", `aria-haspopup="dialog"`) that opens
   the legend as a popover; the ruler; one lane per category in preset order,
   parents above children with `└`, every lane count rolled up for parents
   ("Offense (3)"), children's clips drawn on the parent lane as 1px outline
   ticks in the parent colour; the playhead a 1px `--text` line with a 9px
   round head; the selected clip a 1px `--text` outline offset 1; the marked
   region as on the scrub bar, across ruler and lanes. The "Duration / Current
   Time" line is gone (R1-a1).
8. **Side panel (Clip Library)**: a vertical grip centred on its left hairline.
   Header: "Clip Library" (Space Grotesk 700 18) + "10 of 10 · 4:52" (Plex Mono
   11, muted) + "Export Clips ▾" as a **hairline** button. Row: "▶ Present",
   "Open Clips Folder", "Share project" text buttons with icons. Row: search
   "Search library", "Filter", sort. Row: Cards / Table segmented at the right.
   Cards are ruled rows: thumbnail with duration badge (ink in both themes),
   title (Plex Sans 600 14), category line "▪ Offense › Pick & Roll" (parent
   muted), then "Q1  03:12  [✓ Keep ▾]" (no date). Actions (jump, play,
   delete) show on hover and keyboard focus (the app has no card selection), 28px targets.
9. **Status control** (System "Clip card"): glyph + word + chevron, 20px high,
   1px hair border, opens the choice. Keep ✓, Review ?, Discard ⊘ (no ×, no
   squares); Discard in meta.

### Timeline zoom while marking (LEDGER round 4 result, PRODUCTION "New behaviour")

"While marking (after Z), the timeline zooms in around the playhead so the
region is at least ~70px wide, labelled 'Zoomed in to mark', and returns to the
previous zoom on M or Esc. The '0:18' duration tab sits on the ruler from
Mark In to the playhead." The board also draws, in the timeline header, a
"Whole game" overview strip (a 1px rule with one 2×7px tick per clip in its
category colour and a 12×11 outlined box for the visible window) and the zoom
control as "− 40x +" buttons (`aria-label` "Zoom out" / "Zoom in").

### Select Project (Final-Select-Project, LEDGER R2-p*, R3-p1, R4-p*)

Read `final-renders/Final-Select-Project.png`. A 960px modal (raised, 1px
rule, no radius, no shadow) over a near-opaque scrim, opening on launch.
Title band 56px: "Select project" (Space Grotesk 700 20, sentence case) and a
close button. Two panes:

- Left: "Recent projects" + count "3" (no "projects" repeated). Rows on a
  two-column grid: name (Space Grotesk 600 16) + rename pencil + on the most
  recent row a small hairline tag "Last project" (Plex Mono 11); file name in
  Plex Mono; "Last opened: 22 Nov 2026" and "Created: 22 Nov 2026" on every
  row. Every row has the same filled "Open" button (primary: paper on dark);
  it is always visible on the most recent row and revealed on the other rows
  on hover or keyboard focus (the board's CSS: `.row .open { opacity: 0 }`,
  `.row.cur .open, .row:hover .open, .open:focus-visible { opacity: 1 }`). The
  trash shows on row hover and focus only, at the far right; the whole row
  opens the project. A missing video shows a hairline "⚠ Video
  missing" badge followed by a "Locate video…" text button.
- Right: three rows in one pattern (icon, bold label, one line under it):
  "Create new project" / "Start with a new video file"; "Open shared project" /
  "Open a folder another coach shared, or a project you saved earlier";
  "Import from YouTube or Vimeo" / "This relies on YouTube and Vimeo and may not
  always work." with the link input and an "Import" button.
- Behind it, the empty workspace with current strings and the mark (88px,
  text-2) with the net's knots hanging under the hoop (tapered column, fading,
  ending inside the well). The empty-state text sits below, under the modal.

### Present (Final-Present, LEDGER R2-r*, R3-r*, R4-r1)

Read `final-renders/Final-Present.png`. Black in both themes. Footage and
caption band centred as one block (1200×675 at 1440×900). Under the picture,
8px of segmented progress, one segment per clip, 8px gaps: played in paper at
60%, upcoming in paper at 18%, the current clip in orange at 38% with an
orange fill to the playback position. Caption band 26px below: "Clip 4 of 10"
(Plex Mono 30, text-2, the number in paper) and on the **same line** the filled
category chip (category colour, ink `#1B1813` text always, 700, 24px, padding
6/14; at 24px bold it is large text, so 3:1 suffices, and every default colour
clears it: Plum 3.17, Pink 5.23, Orchid 5.20, Violet 4.08, Mauve 3.18, Blue
5.20, Steel blue 5.20, Slate 3.16, Teal 3.69, Green 4.56, Leaf 5.22, Sea green
5.21, Olive 3.19, Coral 5.04, Ochre 4.70, Uncategorised 4.42, per the System
table's "On ink" column); the title
alone below it (Plex Sans 600 60, paper). Controls at the right end of the
caption band: previous / pause / next as 64px squares with a 1px rule border
(pause bars in orange); under them the auto-advance switch (`role="switch"`,
label text, a 46×26 track, knob right and track filled with "On" when on, knob
left and track hollow with "Off" when off). Exit (56px, × in text-2) in the
top-right gutter. After 3 s without pointer movement the controls, the
switch, the exit and the cursor fade out over 200 ms; progress, count, title
and chip stay; the next pointer move or keyboard focus brings them back.

### Spec conflicts, resolved (follow these; do not re-decide)

- PRODUCTION lists "Replay drawings 4s" and a "This clip" label on the quarter
  row. Both were superseded later: R4-a2 ("Draw" button + "Drawings on screen:
  4s") and R3-a6 (quarter row removed from the mark row). Build the later ones.
- The System board heads the palette "Proposed, awaiting owner approval"; the
  ledger records it APPROVED on 2026-11-28. Use it.
- LEDGER line 10 ("Offensive Rebound moves to #0B7972") is superseded by the
  approved palette (`#489A7B`).
- PRODUCTION says zoom returns "on M or Esc"; this plan also restores on Clear
  Marks, which calls the same handler as Esc.
- The scrim (owner call after review): follow the Final Select Project board,
  `--scrim: rgba(0,0,0,.6)` in dark; the light theme takes the System's ink at
  45%. These are the `--bg-overlay` values set in Stage 1.
- The "Whole game" overview strip is on the Final workspace board but not in
  the ledger text. Owner call after review: build it, read-only (Stage 4).
- Present sizes: the System board's type table gives "Present title 32/40",
  "Present counter 28/32" and its overlay specimen a 600-weight chip at 28px;
  the Final-Present board, which won the ranking, uses counter 30, title 60
  and a 700-weight chip at 24px. Follow Final-Present.
- The macOS icon (owner call after review): pad to Apple's icon grid, about
  824 of 1024 px of content. Windows and Linux icons stay unpadded.
- System "Empty state" says one heading, one line, one action. The empty well
  today also lists keyboard shortcuts, which is a shipped hint; keep the list
  (fixed in Stage 3) under the action. The no-feature-loss rule wins.
- The board shows every category lane, including empty ones ("└ Fast Break (0)").
  Build that.
- Status control (deviation, recorded on purpose): the System draws it as
  glyph + word + chevron that "opens a menu". This plan builds the same look
  over a native `<select>` (Step 3.3), which gives keyboard and screen-reader
  behaviour for free and needs no new menu code. The open list is the
  platform's, not a styled popover.
- Present chip contrast: always ink text on the category colour (large text,
  3:1), not `inkOn`. The four PRODUCTION "polish the final ranking suggested"
  items are built (owner call), the site hero crop in plan 050.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Install | `npm ci` | exit 0 (only if `ls node_modules/.bin/tsc` fails) |
| Unit tests | `npm test` | exit 0; last lines show `ℹ fail 0` and a `ℹ pass N` count |
| Typecheck | `npx tsc --noEmit -p .` | exit 0 |
| Locale lint | `npm run lint:locales` | exit 0, prints `11 locale files, N keys each: clean` |
| Full build | `npm run build` | exit 0 (prebuild runs `lint:locales`, then `tsc`, then webpack) |
| Run from source | `npm run build` then `./node_modules/.bin/electron . --inspect=9229 --remote-debugging-port=9222 --user-data-dir=/private/tmp/bva-049/run` | window opens; `curl -s http://127.0.0.1:9222/json/list` lists a `page` |
| Package (icons only) | `npm run build && npm run package` | exit 0; `out/BasketballVideoAnalyzer-darwin-arm64/` exists |

Shell rule: every command as a plain program with arguments. No `bash -c`, no
`eval`. Longer than one command: write a script file and run it. `npm run
package` does **not** compile: always `npm run build` first. Call the electron
binary directly; `npx` swallows `--inspect`. Never drive the app with
`osascript` or OS-level keystrokes (they type into whatever app is frontmost);
use CDP only.

## Suggested executor toolkit

- `stacked-prs` skill, if available, for the `gh stack` workflow.
- `read-the-damn-docs` before using `<Trans>` from react-i18next v15
  (`components` prop with named tags) and CSS `color-mix()` (Chromium 120 in Electron 28 supports it).
- `good-css` while writing the CSS Modules; `impeccable critique` on the after
  screenshots of Stages 3, 5 and 6 if available.

## Scope

**In scope, by stage** (the only files you may modify or create):

Stage 1 · tokens, type, mark, icons
- `src/renderer/styles/variables.css`, `src/renderer/index.tsx` (font imports), `src/renderer/index.html` (body rule)
- `src/renderer/components/Mark.tsx`, `src/renderer/App.tsx` (the `<Mark />` call only)
- Every `src/renderer/styles/*.module.css` that needs the `--text-white` → `--on-primary` swap, the accent re-pointing or the backdrop fixes listed in Stage 1
- `src/renderer/components/StatsDashboard.tsx` (the `PRIMARY` constant only)
- `src/shared/scoutingReport.ts` (fallback colour), `src/shared/scoutingReport.test.mts` (its assertion)
- `assets/icon.png`, `assets/icon.icns`, `assets/icon.ico`

Stage 2 · category defaults, status label, single-line paths
- `src/main/database.ts` (`insertDefaultCategories` only)
- `src/renderer/components/CategoryManager.tsx` (`colorPresets`, the `↳` glyph)
- `src/renderer/utils/constants.ts` (`CLIP_STATUSES` order)
- `src/renderer/utils/clipFilters.ts`, `clipFilters.test.mts` (add `categoryPath`)
- `src/renderer/components/CategoryTag.tsx` (create), `src/renderer/styles/CategoryTag.module.css` (create)
- `src/renderer/components/ClipLibrary.tsx`, `ClipTable.tsx`, `Timeline.tsx`, `ClipFilterBar.tsx` and their CSS modules (tag rendering only)
- `src/renderer/components/ClipCreator.tsx`, `src/renderer/styles/ClipCreator.module.css` (category picker rows only)
- `src/renderer/components/CourtClipDetail.tsx`, `src/renderer/components/ShareReviewModal.tsx` and their CSS modules (tag rendering only)
- `src/renderer/components/StatsDashboard.tsx` (`categoryOf` returns the parent name; the `<CourtClipDetail>` call passes it)
- `src/renderer/styles/ClipTable.module.css` (export its `.srOnly` for `composes:`; no change to the rule)
- `src/i18n/locales/*.json` (`statusCut` values)

Stage 3 · workspace
- `src/renderer/App.tsx`, `src/renderer/styles/App.module.css`
- `src/renderer/components/VideoPlayer.tsx`, `src/renderer/styles/VideoPlayer.module.css`
- `src/renderer/components/Timeline.tsx`, `src/renderer/styles/Timeline.module.css`
- `src/renderer/components/ClipLibrary.tsx`, `ClipFilterBar.tsx`, `ClipTable.tsx` and their CSS modules
- `src/renderer/styles/ContextualHint.module.css` (band restyle; the component keeps its API)
- `src/renderer/components/Keycap.tsx`, `src/renderer/styles/Keycap.module.css` (create)
- `src/renderer/components/StatusControl.tsx`, `src/renderer/styles/StatusControl.module.css` (create)
- `src/renderer/components/Chevron.tsx` (create: the one chevron, an inline SVG in a span)
- `src/renderer/utils/keycaps.ts`, `keycaps.test.mts`, `marking.ts`, `marking.test.mts`, `timelineLanes.ts`, `timelineLanes.test.mts` (create)
- `src/renderer/utils/constants.ts` (status glyphs)
- `src/i18n/locales/*.json`, `scripts/lint-locales.mjs` (one tag-parity check)

Stage 4 · timeline zoom while marking
- `src/renderer/components/Timeline.tsx`, `src/renderer/styles/Timeline.module.css`
- `src/renderer/utils/timelineZoom.ts`, `timelineZoom.test.mts` (create)
- `src/i18n/locales/*.json`

Stage 5 · Select Project
- `src/renderer/components/ProjectSelector.tsx`, `src/renderer/styles/ProjectSelector.module.css`
- `src/renderer/components/YouTubeImport.tsx`, `src/renderer/styles/YouTubeImport.module.css`
- `src/renderer/App.tsx` (the `handleSelectProject` locate flag and the new selector / player props)
- `src/renderer/components/VideoPlayer.tsx`, `src/renderer/styles/VideoPlayer.module.css` (empty well only)
- `src/renderer/components/NetKnots.tsx` (create)
- `src/i18n/locales/*.json`

Stage 6 · Present mode
- `src/renderer/components/PresentMode.tsx`, `src/renderer/styles/PresentMode.module.css`
- `src/renderer/utils/presentProgress.ts`, `presentProgress.test.mts` (create)
- `src/i18n/locales/*.json`

Stage 7 · rest of the app on the system
- `src/renderer/components/Toast.tsx`, `src/renderer/styles/Toast.module.css` (surface, roles, timing, placement, exit)
- `src/renderer/contexts/ConfirmContext.tsx`, `src/renderer/styles/ConfirmDialog.module.css`
- Modal frames: `src/renderer/styles/App.module.css` (`.modal*`), `ShortcutsModal`, `ShareProjectModal`,
  `InstructionsModal`, `FeedbackModal`, `VideoProjectChooser`, `ShareReviewModal`, `ClipCreator` `.module.css` files
  (frame, title, footer order only)
- Menus: `ClipLibrary.module.css` (export menu), `ClipFilterBar.module.css` (sort menu, filter popover), `VideoPlayer.module.css` (speed, volume, replay menus)
- `src/renderer/styles/ClipTable.module.css` (row, header, bulk bar)
- `src/renderer/styles/ClipCreator.module.css` (quarter and player segments)
- `src/renderer/components/PlayheadProgress.tsx`, `src/renderer/styles/PlayheadProgress.module.css` (create), used in
  `ConvertProgress.tsx`, `ShareProjectModal.tsx`, `OpenSharedProjectModal.tsx`, `YouTubeImport.tsx`, `ClipCreator.tsx`,
  `ClipLibrary.tsx` (export); the loading spinner in `src/renderer/index.html`
- `src/renderer/utils/keycaps.ts`, `keycaps.test.mts` (shortcut rows)
- `src/renderer/styles/variables.css` (the `--progress-bar` token only)
- `src/renderer/components/VideoPlayer.tsx` and `src/renderer/components/ClipFilterBar.tsx` (popover presence for their menus)
- `src/renderer/styles/ProjectSelector.module.css` (modal motion)
- `src/renderer/hooks/useToast.ts`, `src/renderer/contexts/ToastContext.tsx` (read; change only if the exit needs it, which Step 7.3 says it does not)
- `src/renderer/components/VideoProjectChooser.tsx` and its CSS module (it shares `ConfirmDialog.module.css`; check and fix only what the shared rules break)
- `src/renderer/hooks/usePresence.ts` (create: keeps a closing element mounted for its exit animation)
- `src/renderer/components/ClipLibrary.tsx` (empty state, donation nudge, Export menu keyboard, export progress), `src/renderer/components/ContextualHint.tsx` (optional action)
- `src/renderer/components/ShortcutsModal.tsx`, `src/renderer/components/KeyBindingEditor.tsx` (keycaps)
- `src/renderer/App.tsx` (panel animation flag), `src/renderer/components/Timeline.tsx` ("clip created" animation),
  `src/renderer/components/PresentMode.tsx` (clip-change fade)
- Every `*.module.css` that uses `var(--font-mono)` (tabular figures)
- `src/i18n/locales/*.json` (`app.clips.startCuttingClips` value)

Every stage, last: `plans/README.md`, the 049 row's Status cell only.

**Out of scope** (do not touch):

- The website repo (`../website/`): its copy, the iPhone `DownloadButton`
  check, the FAQ, and the `design-system.md` keep-list amendment are
  PRODUCTION items for the site and get their own plan.
- `src/main/main.ts`, `src/main/preload.ts`, the database schema, IPC. The
  stored status value stays `"cut"`.
- Feature changes on no board: no new shortcuts. PRODUCTION's four "Polish
  the final ranking suggested" items are **in** scope (owner call after
  review): the scrub-bar "In" tick (Stage 3), the outlined "Create new
  project" (Stage 5), the larger Present picture (Stage 6); the fourth, the
  site hero crop, belongs to plan 050.
- The content and layout of Settings, Stats, Create Clip, Share, feedback and
  instructions. Stage 7 gives them the System's modal frame, menus,
  segmented controls, progress device, keycaps and motion; it does not
  rearrange what is inside them.
- Nothing about toasts beyond the System board's surface, timing,
  placement and exit (Stage 7).
- Existing projects' category colours (`categories` table). Only preset rows
  change.
- The two open owner calls (see "Do not decide").

## Git workflow

- Stack with `gh stack`, bottom (safest) first. Branch names:
  1. `01-rebrand-tokens`
  2. `02-rebrand-categories`
  3. `03-rebrand-workspace`
  4. `04-rebrand-mark-zoom`
  5. `05-rebrand-select-project`
  6. `06-rebrand-present`
  7. `07-rebrand-system`
- Start: `git switch main && git pull --ff-only` then `gh stack init 01-rebrand-tokens`.
  After Stage N is committed and green: `gh stack add 0<N+1>-rebrand-<slug>`.
  Never pass `-A` or `-u` to `gh stack add` (stage files by name with `git add <path>`).
- Commits: conventional, e.g. `feat(brand): swap teal and plum graphite for the rust and orange tokens`,
  `feat(categories): approved default palette and "Discard" status label`,
  `feat(workspace): rebranded transport, mark band, timeline lanes and library header`,
  `feat(timeline): zoom in while marking and restore after`,
  `feat(projects): two-pane Select Project with Locate video`,
  `feat(present): caption band, segmented progress and idle-hiding controls`,
  `feat(ui): toasts, dialogs, menus, progress and motion on the design system`.
  Recent style: `fix(video): progress without a duration, sweep crashed copies, no double copy (#110)`.
- Never mention AI tooling in commits or PR text; no AI co-author lines.
- Push and open PRs (`gh stack submit`) only if the operator asked. Each PR
  description carries the stage's no-feature-loss checklist ticked, the
  visible differences from the Final renders, and "the nine non-en/pt locale
  strings are machine translations". Screenshots: save them under
  `shots-049/` (capture recipe); the orchestrator uploads them to the
  `pr-assets` branch and embeds them. Never push to or delete `pr-assets`.
- Later stages are rebased with `gh stack rebase` if a lower PR changes in review.

## Steps

### Step 0: Install, baseline, and the screenshot fixture

1. `ls node_modules/.bin/tsc` → prints the path (else `npm ci`).
   `npm test` → `ℹ pass 469`, `ℹ fail 0`. `npm run build` → exit 0.
2. Make the scratch tree: `mkdir -p /private/tmp/bva-049/tools /private/tmp/bva-049/media`.
   Create `/private/tmp/bva-049/.metadata_never_index` (empty file) so Spotlight does
   not index the footage.
3. Fixture video (nothing suitable is in the repo; the files under
   `../marketing/brag-output/` are screen recordings of the app, do not use them):
   ```
   ffmpeg -f lavfi -i testsrc2=size=640x360:rate=15 -f lavfi -i sine=frequency=220:sample_rate=44100 -t 5139 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac -shortest /private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4
   ffmpeg -f lavfi -i testsrc2=size=640x360:rate=15 -t 120 -c:v libx264 -preset ultrafast -pix_fmt yuv420p /private/tmp/bva-049/media/lobos-v-benfica-2026-11-08.mp4
   ```
   Do **not** create `practice-2026-11-19.mov`: that project's video is meant
   to be missing.
   Scratch paths use `/private/tmp`, not `/tmp`: `/tmp` is a symlink on macOS,
   and the media protocol compares real paths (`src/main/main.ts:372-395`).
   **Verify**: `ffprobe -v error -show_entries format=duration -of csv=p=0 /private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4` → about `5139`.
4. Write `/private/tmp/bva-049/tools/cdp.mjs` (Node 22 has a global `WebSocket`):
   ```js
   // node cdp.mjs <port> shot <out.png> [width] [height]
   // node cdp.mjs <port> eval "<js expression>"        (renderer, port 9222)
   // node cdp.mjs <port> key <key> [code] [keyCode] [modifiers]
   // node cdp.mjs <port> move <x> <y>
   // node cdp.mjs <port> main "<js expression>"        (main process, port 9229)
   import { writeFileSync } from "node:fs";
   const [port, cmd, ...args] = process.argv.slice(2);
   const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
   const target = cmd === "main" ? list[0] : list.find(t => t.type === "page");
   const ws = new WebSocket(target.webSocketDebuggerUrl);
   await new Promise(r => ws.addEventListener("open", r, { once: true }));
   let id = 0; const waiting = new Map();
   ws.addEventListener("message", e => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
   const send = (method, params = {}) => new Promise(r => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
   const sleep = ms => new Promise(r => setTimeout(r, ms));
   if (cmd === "shot") {
     const [out, w = "1440", h = "900"] = args;
     await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
     await sleep(800);
     const res = await send("Page.captureScreenshot", { format: "png" });
     writeFileSync(out, Buffer.from(res.result.data, "base64"));
   } else if (cmd === "eval" || cmd === "main") {
     const res = await send("Runtime.evaluate", { expression: args[0], awaitPromise: true, returnByValue: true, includeCommandLineAPI: true });
     console.log(JSON.stringify(res.result?.result?.value ?? res.result));
   } else if (cmd === "key") {
     const [key, code = key, keyCode = "0", modifiers = "0"] = args;
     // Printable keys need keyDown with text; Tab, Escape and arrows need rawKeyDown.
     const down = key.length === 1 ? "keyDown" : "rawKeyDown";
     for (const type of [down, "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: +keyCode, nativeVirtualKeyCode: +keyCode, modifiers: +modifiers, text: type === "keyDown" ? key : undefined });
   } else if (cmd === "move") {
     await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: +args[0], y: +args[1] });
   }
   ws.close();
   ```
5. **The fixture is seeded straight into SQLite, fresh for every run.** Do
   not build a profile once and copy it: the media protocol only serves clip
   files inside the *current* profile's `clips/` folder (`main.ts:389`,
   `getClipsDirectory()` = `userData/clips`), so a copied profile's clip rows
   point at files the app refuses to show. The schema facts the seed relies
   on (all at `12c8166`, none change in this plan):
   - `projects (id, name, video_path, video_name, description, created_at, last_opened)` (`database.ts:673-682`);
   - `categories (id, name, color, description, parent_id, project_id, created_at)` (`:686-696`);
   - `clips (id, project_id, video_path, output_path, thumbnail_path, start_time, end_time, duration, title, categories, players, quarter, court_x, court_y, notes, status, created_at)` (`:727-747`)
     plus `drawings_key`, `overlay_path` (nullable, `:813-817`);
   - `uid` and `updated_at` columns are nullable and **backfilled at every
     launch** by `addPermanentIds` (`database.ts:155`, `permanentIds.ts`);
   - `project_videos` rows are created from `projects` at every launch by
     `migrateProjectVideos` (`INSERT OR IGNORE … SELECT … FROM projects`, `projectVideos.ts:20-33`);
   - the quarter is stored as `"Q1"`…`"OT"` (`ClipCreator.tsx:483`), status as `keep` / `review` / `cut`,
     categories as a JSON id array such as `[2]`.

   Write `/private/tmp/bva-049/tools/seed.sql`:
   ```sql
   INSERT INTO projects (name, video_path, video_name, created_at, last_opened) VALUES
     ('Practice 19 Nov', '/private/tmp/bva-049/media/practice-2026-11-19.mov', 'practice-2026-11-19.mov', '2026-11-19 18:00:00', '2026-11-19 20:00:00'),
     ('Lobos scouting, 3 games', '/private/tmp/bva-049/media/lobos-v-benfica-2026-11-08.mp4', 'lobos-v-benfica-2026-11-08.mp4', '2026-11-09 10:00:00', '2026-11-20 21:00:00'),
     ('SIMECQ vs Lobos, Sen. M', '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'simecq-lobos-2026-11-22.mp4', '2026-11-22 20:00:00', '2026-11-22 23:00:00');
   -- Project 3 keeps the September palette: an existing project keeps its colours.
   INSERT INTO categories (name, color, parent_id, project_id) VALUES
     ('Offense','#B15F43',NULL,3), ('Pick & Roll','#A94EBC',1,3), ('Isolation','#3B7B9B',1,3), ('Fast Break','#5D7E30',1,3), ('Post Up','#BC4E85',1,3),
     ('Defense','#4075BF',NULL,3), ('Man-to-Man','#1C9C71',6,3), ('Zone Defense','#826BC7',6,3), ('Press','#947538',6,3),
     ('Transition','#3B9B3B',NULL,3),
     ('Rebounding','#A144E4',NULL,3), ('Offensive Rebound','#D06125',11,3), ('Defensive Rebound','#D4355D',11,3),
     ('Turnovers','#D926BB',NULL,3), ('Special Plays','#8F8F14',NULL,3);
   INSERT INTO clips (project_id, video_path, output_path, start_time, end_time, duration, title, categories, players, quarter, status) VALUES
     (3, '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'pending', 192, 216, 24, 'Horns into early drag', '[2]', '[]', 'Q1', 'keep'),
     (3, '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'pending', 1085, 1116, 31, '2-3 zone, short corner leak', '[8]', '[]', 'Q2', 'keep'),
     (3, '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'pending', 1480, 1502, 22, 'Transition, early rim run', '[10]', '[]', 'Q2', 'review'),
     (3, '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'pending', 1797, 1811, 14, 'Box-out miss, #21 crashes', '[12]', '[]', 'Q2', 'cut'),
     (3, '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'pending', 2050, 2078, 28, 'Full-court press break', '[9]', '[]', 'Q3', 'review'),
     (3, '/private/tmp/bva-049/media/simecq-lobos-2026-11-22.mp4', 'pending', 2475, 2501, 26, 'Post seal, left block', '[5]', '[]', 'Q3', 'keep');
   ```
   Ids are deterministic because every run starts from an empty database:
   projects 1-3, categories 1-15 in insert order, clips 1-6.

   Write `/private/tmp/bva-049/tools/seed.sh` and run it from `app/` as
   `sh /private/tmp/bva-049/tools/seed.sh /private/tmp/bva-049/run`:
   ```sh
   set -e
   P="$1"; W=/private/tmp/bva-049; V="$W/media/simecq-lobos-2026-11-22.mp4"
   command rm -rf "$P"; mkdir -p "$P/clips"
   # 1. Let the app create the schema and seed its presets, then stop it.
   ./node_modules/.bin/electron . --user-data-dir="$P" >/dev/null 2>&1 &
   PID=$!
   i=0
   until [ "$(sqlite3 "$P/clip-cutter.db" "select count(*) from category_presets" 2>/dev/null)" = "15" ]; do
     i=$((i+1)); if [ $i -gt 60 ]; then kill $PID; echo "schema timeout"; exit 1; fi; sleep 1
   done
   sleep 2; kill $PID; wait $PID 2>/dev/null || true
   # 2. Rows.
   sqlite3 "$P/clip-cutter.db" < "$W/tools/seed.sql"
   # 3. Clip files and thumbnails inside this profile's clips folder.
   for row in 1:192:216 2:1085:1116 3:1480:1502 4:1797:1811 5:2050:2078 6:2475:2501; do
     n=${row%%:*}; rest=${row#*:}; a=${rest%%:*}; b=${rest#*:}
     ffmpeg -v error -y -ss "$a" -to "$b" -i "$V" -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac "$P/clips/clip$n.mp4"
     ffmpeg -v error -y -ss "$a" -i "$V" -frames:v 1 "$P/clips/clip${n}_thumb.jpg"
   done
   sqlite3 "$P/clip-cutter.db" "update clips set output_path = '$P/clips/clip' || id || '.mp4', thumbnail_path = '$P/clips/clip' || id || '_thumb.jpg'"
   ```
   **Verify** (once, on `main`): `sqlite3 /private/tmp/bva-049/run/clip-cutter.db "select count(*) from clips; select count(*) from projects; select count(*) from categories;"`
   → `6`, `3`, `15`. Launch on it (next item): the selector lists three
   projects, "Practice 19 Nov" shows "Video missing", and opening "SIMECQ vs
   Lobos, Sen. M" shows six cards with thumbnails.
   If the app refuses the seeded rows (an error in the main log, cards without
   thumbnails, or the selector not listing the projects), STOP and report the
   log line; do not fall back to driving the UI by hand.
6. **Capture recipe** (used by every stage; `<S>` = stage number `1`-`7`,
   `<screen>` = the state name the stage lists, `<theme>` = `dark` or
   `light`, `<when>` = `before` or `after`). Files go to
   `/Users/kauredo/code/personal/basketball-video-analyzer/shots-049/<S>/<S>-<screen>-<theme>-<when>.png` (create the folder with
   `mkdir -p`). The orchestrator publishes them to `pr-assets` and embeds
   them in the PR; you never push `pr-assets`.
   1. `npm run build`, then `sh /private/tmp/bva-049/tools/seed.sh /private/tmp/bva-049/run`
      (seed with the code under test, so preset rows come from that stage).
   2. Launch: `./node_modules/.bin/electron . --inspect=9229 --remote-debugging-port=9222 --user-data-dir=/private/tmp/bva-049/run`.
      `--inspect=9229` lets you stub native dialogs in the main process when a
      stage needs it: `node /private/tmp/bva-049/tools/cdp.mjs 9229 main "require('electron').dialog.showOpenDialog = async () => ({ canceled: false, filePaths: ['<path>'] })"`.
   3. Theme: `cdp.mjs 9222 eval "localStorage.setItem('theme','<theme>'); location.reload()"`, wait 3 s.
      (The app stores the theme as the raw string under `theme`, `App.tsx:265-277`.)
   4. Drive to the stage's states (each stage lists them) with `eval` (clicks,
      `document.querySelector('video').currentTime = <s>`), `key` (e.g.
      `key z KeyZ 90`, `key m KeyM 77`, `key Escape Escape 27`) and `move`;
      capture each with `cdp.mjs 9222 shot /Users/kauredo/code/personal/basketball-video-analyzer/shots-049/<S>/<S>-<screen>-<theme>-<when>.png 1440 900`.
   5. "before" runs on the stage's base: `main` for Stage 1, the previous
      stage's branch for the others. Check it out, build, seed, capture, then
      switch back to the stage branch, build, seed, capture "after".
   6. Read every after PNG yourself and compare it with the matching
      `final-renders/*.png`. List visible differences in the PR description.

### Stage 1 · Tokens, type, mark and icons (`01-rebrand-tokens`)

Goal: the whole app wears the new grounds, text and type; the accent appears
only on the cut (Mark In, Mark Out, the marked region, Create Clip); primary
buttons are paper on dark and ink on light; the light theme keeps an ink
video well; the new mark is in the header; the app icons come from the brand
package; no teal or plum hex remains.

#### Step 1.1: Rewrite the token values in `variables.css`

Keep every existing token **name** (120+ call sites depend on them) and
change values; add the new tokens below. Dark block (`:root, [data-theme="dark"]`):

| Token | New value | Notes |
|---|---|---|
| `--color-primary` | `#F6F2EA` | primary fill: paper on dark |
| `--color-primary-dark` | `#E5DFD1` | primary hover |
| `--on-primary` (new) | `#1B1813` | label on a primary fill |
| `--color-accent` (new) | `#FF964F` | the clip being cut |
| `--color-accent-hover` (new) | `#FFAD73` | |
| `--on-accent` (new) | `#1B1813` | never white on orange |
| `--color-accent-fill` (new) | `color-mix(in srgb, var(--color-accent) 22%, transparent)` | marked region |
| `--color-accent-ink` | `var(--text-primary)` | its 28 uses are selection and active states, which the System draws in `--text`; the accent is not theirs |
| `--color-danger`, `-dark`, `-ink` | unchanged (`#d32f2f`, `#c62828`, `#ef9a9a`) | |
| `--track` | `#4A443A` | rule |
| `--bg-main` | `#1B1813` | ground |
| `--bg-surround` (new) | `#12100D` | video well, empty well |
| `--bg-primary`, `--bg-secondary` | `#1B1813` | ground |
| `--bg-tertiary` | `#23201A` | raised |
| `--bg-quaternary` | `#2C2821` | raised-2 |
| `--bg-overlay` | `rgba(0, 0, 0, 0.6)` | scrim |
| `--bg-hover` | `rgba(246, 242, 234, 0.05)` | |
| `--border-color`, `--border-color-light` | `#37322A` | hair |
| `--border-color-hover` | `#4A443A` | rule |
| `--text-primary` | `#F6F2EA` | |
| `--text-secondary` | `#BFB39C` | text-2 |
| `--text-tertiary`, `--text-muted` | `#A39880` | muted / meta |
| `--focus-ring-color` | `var(--text-primary)` | System: "focus: 2px --text" |
| `--focus-ring-within` | `0 0 0 2px var(--text-primary)` | |
| `--on-black-text` (new) | `#F6F2EA` | theme-independent, for black or ink surfaces (Present, thumbnail badges, empty well) |
| `--on-black-text-2` (new) | `#BFB39C` | |
| `--on-black-accent` (new) | `#FF964F` | Present playback only |
| `--on-black-rule` (new) | `#4A443A` | |
| `--on-black-knot` (new) | `#5C5648` | net knots in the empty well (Stage 5) |
| `--on-black-hover` (new) | `#2C2821` | control hover on black (Present, Stage 6) |
| `--on-category-ink` (new) | `#1B1813` | text on a filled category chip (Present, Stage 6), theme-independent |
| `--ease` (new) | `cubic-bezier(0.2, 0.8, 0.2, 1)` | |
| `--t-quick` / `--t-pop` / `--t-panel` (new) | `120ms` / `200ms` / `240ms` | |
| `--transition-fast` | `120ms` | hover and press |
| `--font-size-2xs` … `--font-size-xl` | `11px`, `12px`, `13px`, `14px`, `18px`, `22px` | System app scale |
| `--button-height` | `32px` | System "Buttons: 32 px high" |
| `--input-height` | `30px` | System "Search and select: 30 high" |
| `--font-display` | `"Space Grotesk Variable", "Space Grotesk", "IBM Plex Sans Variable", system-ui, sans-serif` | Greek falls back to Plex Sans |
| `--font-mono` | `"IBM Plex Mono", "IBM Plex Sans Variable", "Menlo", "Consolas", monospace` | per-glyph fallback: Greek letters in micro-labels use Plex Sans |

Delete `--color-accent-on-dark` (its three uses are replaced in Step 1.3).
Rewrite the comments above each group in one or two plain lines that say
what the token is for; delete the old contrast arithmetic that described the
teal and plum values. Keep the workspace floor block (`--video-min-height`
etc.) and its comment untouched.

Light block (`[data-theme="light"]`): `--color-primary: #1B1813; --color-primary-dark: #3B372E; --on-primary: #F6F2EA;
--color-accent: #AD430D; --color-accent-hover: #8E360A; --on-accent: #FFFFFF; --track: #BFB39C;
--bg-main: #F6F2EA; --bg-surround: #1B1813; --bg-primary: #F6F2EA; --bg-secondary: #F6F2EA; --bg-tertiary: #EDE7DB; --bg-quaternary: #E5DFD1;
--bg-overlay: rgba(27, 24, 19, 0.45); --bg-hover: rgba(27, 24, 19, 0.05); --border-color: #DED5C4; --border-color-light: #DED5C4; --border-color-hover: #BFB39C;
--text-primary: #1B1813; --text-secondary: #5C5648; --text-tertiary: #5C5648; --text-muted: #8B8272;
--color-danger-ink: #b3261e` (unchanged). Delete the light `--focus-ring-color` and
`--color-accent-ink` overrides (the root values now follow `--text-primary`).
Leave `--color-success*`, `--color-warning*`, `--color-info*` as they are.

**Verify**: `grep -c "color-accent-on-dark" src/renderer/styles/variables.css` → `0`.
`grep -nE "#0b7972|#075450|#3ed0c2|#151319|#1c1a21|#232028|#2a2733|#ede9f2|#a79fb4|#9a93ab|#756d83|#7a7386|#2c2834|#443e51|#56506a" -i src/renderer/styles/variables.css` → no output.

#### Step 1.2: Fonts and the first-paint body

In `src/renderer/index.tsx`, replace the three Plex Mono imports with the
all-subset files: `@fontsource/ibm-plex-mono/400.css`, `/500.css`, `/600.css`
(they exist: `ls node_modules/@fontsource/ibm-plex-mono/{400,500,600}.css`).
Keep the two variable-font imports and the "Self-hosted" comment. In
`src/renderer/index.html`, add `font-size: 13px; line-height: 1.4;` to the
`body` rule (System body 13/18). Do not change the root `html` font size:
spacing tokens are in `rem`.

Greek: in `index.tsx`, inside `reportLanguage`, also set
`document.documentElement.lang = code;` (nothing sets it today). In
`variables.css` add `--font-weight-display: 700` to `:root` and
`:root:lang(el) { --font-weight-display: 600; }` (System: "In Greek, headings
fall back to Plex Sans 600"). Display headings use
`font-weight: var(--font-weight-display)`.

Apply the display face where the System puts it: modal titles (`.modalHeader h2`
in App.module.css and the other modal CSS files that style their own `h2`),
the header `.title`, and panel headings (Clip Library `h3`). Grep:
`grep -rn "modalHeader h2\|\.modalHeader h2\|clipLibraryHeader h3" src/renderer/styles` and set
`font-family: var(--font-display); font-weight: var(--font-weight-display);` where missing.

**Verify**: `grep -c "latin-" src/renderer/index.tsx` → `0`. `npm run build:renderer` → exit 0.

#### Step 1.3: Re-point the accent and the labels on primary fills

1. In each of the 40 rules listed in "Stage 1 inputs", change
   `color: var(--text-white)` to `color: var(--on-primary)`. Also the
   separate-rule cases: `ClipFilterBar.module.css` `.tick` (line 160),
   `Telestration.module.css` `.widthBtnActive .widthDot` (line 175, a
   background, becomes `var(--on-primary)`), `VideoPlayer.module.css`
   `.annotationTiming` (add `color: var(--on-primary);` to its own rule at
   `:165-168`; the shared rule above it keeps `--text-white` for the danger
   `.annotationDelete`), and check `ShareProjectModal.module.css:107` for a
   label colour set elsewhere; wherever text or an icon sits on a
   `--color-primary*` fill it must read `--on-primary`. `--text-white` on
   `--color-danger` fills stays white.
   Delete the dead rules: `grep -n "stepNumber" src/renderer/App.tsx` prints
   nothing → delete `.stepNumber` (`:779`) and `.stepNumber p` (`:791`) from
   `App.module.css`; `grep -n "categoryFilter" src/renderer/components/ClipLibrary.tsx`
   prints nothing → delete every `.categoryFilter` rule from `ClipLibrary.module.css`.
2. Give the cut the accent explicitly:
   - `VideoPlayer.module.css` `.markInBtn`: `background: transparent; border: 1px solid var(--color-accent); color: var(--color-accent);`
     hover `background: var(--bg-quaternary)`. `.markOutBtn`: `background: var(--color-accent); color: var(--on-accent);`
     hover `background: var(--color-accent-hover)`. Remove the `transform`,
     `filter: brightness` and `box-shadow` hover lift from `.markBtn` (System:
     hover is the next surface step, press moves the label 1px down).
   - `.markIn`, `.markOut` (scrub flags): `background: var(--color-accent)`.
   - `.markedRegion`: `background: var(--color-accent-fill)`.
   - `.progressFill`: `background: var(--text-tertiary)` (System: played part in muted).
   - `ClipCreator.module.css` `.createClipBtn`: `background: var(--color-accent); color: var(--on-accent);`
     and its `:hover:not(:disabled)` `background: var(--color-accent-hover)`.
3. Over-video and backdrop fixes:
   - `VideoPlayer.module.css` `.videoControls`: `background: var(--bg-primary); border-top: 1px solid var(--border-color);`
     delete `backdrop-filter` and the `rgba(255, 255, 255, 0.1)` border.
   - The video well is ink in both themes, including the error state:
     `background: var(--bg-surround)` on `VideoPlayer.module.css` `.videoPlayer`
     (`:7`), `.videoContainer` (`:20`), `.videoElement` and `.videoPlaceholder`,
     and on `App.module.css` `.videoContainer` (`:49`) and `.videoSection`
     (`:59`). Those App containers also hold the game picker, the transport
     and the bottom panel, which must stay on the ground: give `.gamePicker`,
     `.bottomPanel` (`App.module.css`) and `.videoControls` (`VideoPlayer.module.css`,
     above) `background: var(--bg-primary)` explicitly. Placeholder and error
     text `color: var(--on-black-text)`, secondary `var(--on-black-text-2)`.
   - `Telestration.module.css` `.toolbar`: `background: var(--bg-tertiary); border: 1px solid var(--border-color-hover);`
   - `ClipLibrary.module.css` `.clipDuration`: `background: var(--bg-surround); color: var(--on-black-text);`
   - `PresentMode.module.css`: `.presentMode { --focus-ring-color: var(--on-black-text); }`,
     `.counter { color: var(--on-black-text-2); }`, and `.playBtn`, `.toggleActive`
     (+ their hovers) `background: var(--on-black-text); color: var(--bg-black);`
     (Present is black in both themes; Stage 6 redraws it).
4. `StatsDashboard.tsx:39`: `const PRIMARY = "#0b7972";` → rename to
   `UNCATEGORISED = "#7F7F7F"` (the uncategorised grey, same value as
   `DEFAULT_CATEGORY_COLOR`) and update the comment at `:231` and the two uses.
5. `src/shared/scoutingReport.ts:44`: fallback `"#0b7972"` → `"#7F7F7F"`;
   `scoutingReport.test.mts:30`: `/width:50%;background:#7F7F7F/`.

**Verify**:
- `grep -rniE "0b7972|075450|3ed0c2|151319|1c1a21|232028|2a2733|ede9f2|a79fb4|9a93ab|756d83|7a7386|2c2834|443e51|56506a" src/renderer src/shared` → no output (exit 1).
- `grep -rn "color-accent-on-dark" src/renderer` → no output.
- `grep -rln "var(--color-accent)" src/renderer/styles` → exactly `ClipCreator.module.css`, `VideoPlayer.module.css` and `variables.css` (its `--color-accent-fill` mix).
- `grep -rnoE "#[0-9a-fA-F]{6}\b" src/renderer/styles --include="*.module.css"` → no output.
- `npm test` → `ℹ fail 0`, still 469 passing.

#### Step 1.4: Redraw `Mark.tsx`

Replace the body with the backboard-screen mark. Props stay
`{ size?: number; className?: string }`; default `size = 30`. When
`size <= 24` render the small-size cut (`viewBox="0 0 16 16"`, the path, rect
and circle from "Target design › Mark", all `fill="currentColor"`); otherwise
the full path (`viewBox="0 0 100 100"`, `fill="currentColor"`,
`fillRule="evenodd"`). Keep `aria-hidden="true"` and `focusable="false"`.
Rewrite the doc comment: the mark is a backboard that is also a video screen,
from `marketing/brand-package`, inherits `currentColor`. `App.tsx:830`
keeps `<Mark />` (30px).

**Verify**: `grep -c "M14,13h72" src/renderer/components/Mark.tsx` → `1`; `grep -c "stroke" src/renderer/components/Mark.tsx` → `0`.

#### Step 1.5: Regenerate the app icons from the brand package

Write `/private/tmp/bva-049/tools/icons.sh` and run it from `app/` (`sh /private/tmp/bva-049/tools/icons.sh`):

```sh
set -e
B=../marketing/brand-package/icons
W=/private/tmp/bva-049
S=$W/icon.iconset
command rm -rf "$S"; mkdir -p "$S"
# macOS only: owner call, pad to Apple's icon grid. The artwork (rounded ink
# square, mark, orange playhead) is scaled to 824 px and centred on a
# transparent 1024 canvas; the brand drawing itself is not changed.
rsvg-convert -w 824 -h 824 "$B/app.svg" -o "$W/app-824.png"
magick "$W/app-824.png" -background none -gravity center -extent 1024x1024 "$W/app-padded-1024.png"
for n in 32 64 128 256 512; do magick "$W/app-padded-1024.png" -resize ${n}x${n} "$W/app-padded-$n.png"; done
# 16 px slot: the small-size cut (System: "At 16 and 24 px use the small-size
# cut"), padded the same way: 13 px of content on a 16 px canvas.
rsvg-convert -w 13 -h 13 "$B/favicon.svg" -o "$W/favicon-13.png"
magick "$W/favicon-13.png" -background none -gravity center -extent 16x16 "$S/icon_16x16.png"
/bin/cp -f "$W/app-padded-32.png"   "$S/icon_16x16@2x.png"
/bin/cp -f "$W/app-padded-32.png"   "$S/icon_32x32.png"
/bin/cp -f "$W/app-padded-64.png"   "$S/icon_32x32@2x.png"
/bin/cp -f "$W/app-padded-128.png"  "$S/icon_128x128.png"
/bin/cp -f "$W/app-padded-256.png"  "$S/icon_128x128@2x.png"
/bin/cp -f "$W/app-padded-256.png"  "$S/icon_256x256.png"
/bin/cp -f "$W/app-padded-512.png"  "$S/icon_256x256@2x.png"
/bin/cp -f "$W/app-padded-512.png"  "$S/icon_512x512.png"
/bin/cp -f "$W/app-padded-1024.png" "$S/icon_512x512@2x.png"
iconutil -c icns "$S" -o assets/icon.icns
# Windows and Linux have no such grid: they take the brand PNGs unpadded.
magick "$B/favicon-16.png" "$B/favicon-24.png" "$B/app-32.png" "$B/app-48.png" "$B/app-64.png" "$B/app-128.png" "$B/app-256.png" assets/icon.ico
/bin/cp -f "$B/app-512.png" assets/icon.png
```

The padding is the owner's call (Apple's grid puts about 824 of 1024 px of
content in the canvas). The brand drawing is otherwise unchanged; the
rounded square's own corner radius (20/100 in `app.svg`) scales with it.

**Verify**:
- `magick identify assets/icon.ico` → 7 lines, sizes 16, 24, 32, 48, 64, 128, 256.
- `iconutil -c iconset assets/icon.icns -o /private/tmp/bva-049/check.iconset && ls /private/tmp/bva-049/check.iconset | wc -l` → `10`.
- `magick /private/tmp/bva-049/check.iconset/icon_512x512@2x.png -trim -format "%wx%h" info:` → `824x824` (or within 2 px), and
  `magick /private/tmp/bva-049/check.iconset/icon_512x512@2x.png -format "%[fx:p{40,40}.a]" info:` → `0` (transparent margin).
- `sips -g pixelWidth -g pixelHeight assets/icon.png` → 512 and 512.
- `npm run build && npm run package`, then
  `cmp assets/icon.icns out/BasketballVideoAnalyzer-darwin-arm64/BasketballVideoAnalyzer.app/Contents/Resources/electron.icns` → no output (identical).

#### Step 1.6: Build, test, screenshots

**Verify**: `npm run build` → exit 0. `npm test` → `ℹ fail 0`.

Screenshots (capture recipe, `<S>` = 1), in **both** themes, `before` on
`main`, `after` on this branch:
- `workspace`: open "SIMECQ vs Lobos, Sen. M", seek to 2162, press Z, seek to 2180 (marking state).
- `select-project`: relaunch, the selector as it opens.
- `settings`: Settings open (shows primary buttons and segmented controls).

Check by eye, then record in the PR: no teal anywhere; Mark In outlined and
Mark Out filled in orange (dark) / rust (light); Save / Create buttons paper
on dark and ink on light with readable labels; the light theme video well is
ink; focus ring visible (Tab once) in both themes. At 1280×800 in `de` and
`el` (Settings → language) the header stays on one line.

### Stage 2 · Category defaults, status label, single-line paths (`02-rebrand-categories`)

#### Step 2.1: `categoryPath` in `clipFilters.ts`, test first

Add to `src/renderer/utils/clipFilters.ts`, directly under `findCategory`
(`:62`), reusing its walk (call `findCategory` for the top level and scan
`children` for the parent; do not write a second tree search):

```ts
/** A category and, for a subcategory, its parent: what a one-line path prints. */
export function categoryPath(
  categories: CategoryNode[],
  id: number,
): { parent: CategoryNode | null; category: CategoryNode } | undefined;
```

Top-level match → `{ parent: null, category }`; child match → `{ parent, category }`;
unknown id → `undefined`. In `clipFilters.test.mts` add cases using the file's
existing `categories` fixture: a parent id, a child id (parent is "Offense"),
an unknown id.

**Verify**: `npm test` → `ℹ fail 0`, at least 3 more passing than before.

#### Step 2.2: The `CategoryTag` component

Create `src/renderer/components/CategoryTag.tsx` and
`src/renderer/styles/CategoryTag.module.css`:

```tsx
interface CategoryTagProps {
  color: string;            // category colour, data
  name: string;
  parentName?: string | null;
  onRemove?: () => void;    // removable variant (filter chip)
  removeLabel?: string;     // aria-label for the × button
}
```

Renders `<span class="tag"><span class="swatch" style={{ background: color }} aria-hidden="true" />{parentName && <><span class="parent">{parentName}</span><span class="sep" aria-hidden="true"> › </span></>}<span class="name">{name}</span>{onRemove && <button …>×</button>}</span>`.
CSS: inline-flex, gap 6px, `font-size: var(--font-size-xs)`, colour `var(--text-primary)`;
`.swatch` 8×8px; `.parent` and `.sep` in `var(--text-tertiary)`; `white-space: nowrap`;
two tags 16px apart through `gap: 16px` on the container that lists them
(`.clipCategories`, the table cell, the bottom-list cell), not a margin on the tag.
The colour never goes behind text. The visible ` › ` is `aria-hidden`; next to
it put `<span className={styles.srOnly}>, </span>` so a screen reader says
"Offense, Pick & Roll". Reuse the existing visually hidden rule
(`ClipTable.module.css:400 .srOnly`) with
`.srOnly { composes: srOnly from "./ClipTable.module.css"; }` in
`CategoryTag.module.css`; do not copy its declarations.

Use it in place of the filled chips:
- `ClipLibrary.tsx:849-858` (cards) and `ClipTable.tsx:388-398` (table):
  resolve each id with `categoryPath(categories, id)`; pass `parentName`.
- `Timeline.tsx:270-304`: replace `chip()` and the `└` span; the bottom list
  shows the path. Uncategorised: `color={DEFAULT_CATEGORY_COLOR}` and the
  existing "No category" / "Unknown category" names.
- `ClipFilterBar.tsx:358-373`: the removable category chip becomes
  `<CategoryTag … onRemove={…} removeLabel={t("app.clips.filter.removeChip", { name })} />`
  inside the existing chip frame (hairline border, raised-2 hover).
- Create Clip's category picker (`ClipCreator.tsx:570-590` for parents,
  `:606-626` for subcategories): today a selected category is a button filled
  with the category colour and `var(--text-white)` text (`style` at
  `:578-588` and `:614-624`). Per the System board's Create Clip specimen
  each row becomes a checkbox (14px square, checked = `--text-primary` fill,
  as in the Filter popover), then the 8px category square, then the name in
  `--text-primary`; subcategory rows keep their `└ ` prefix (tree view).
  Delete the inline `style` colour logic; keep the buttons, their
  `aria-pressed`/selected logic, Select All and Clear exactly.
- `CourtClipDetail.tsx:215-220` (`.detailChip` with `inkOn`) and
  `ShareReviewModal.tsx:33-44` (`Tags`, `inkOn`): render `<CategoryTag>` with
  the parent path. CourtClipDetail receives only `categoryName` and
  `categoryColor` (`CourtClipDetail.tsx:36-47`): add
  `categoryParentName: string | null` to its props, and in
  `StatsDashboard.tsx` extend `categoryOf` (`:231-240`) to return
  `parentName: mapCategories.find(c => c.id === cat.parentId)?.name ?? null`
  (`CourtMapCategory` already carries `parentId`, `courtMap.ts:15`; `null`
  for uncategorised), passed at the call site (`:586-589`). ShareReviewModal's
  tags have only `name` and `color` (`color` may be null: use
  `DEFAULT_CATEGORY_COLOR` `#7F7F7F`) and no parent: render them without a
  path. Remove `inkOn` imports left unused.
Keep `└` in the tree views listed in "Stage 2 inputs". In
`CategoryManager.tsx:567` change `↳ ` to `└ ` (the ledger's tree glyph).
Remove the `inkOn` import from any file where it is now unused
(`grep -n "inkOn" <file>`); `PresentMode.tsx` still uses it until Stage 6.

**Verify**: `grep -rn "chipSub" src/renderer` → no output (delete the `.chipSub` CSS too).
`grep -rln "inkOn" src/renderer/components` → only `PresentMode.tsx` (until Stage 6).
`grep -c "var(--text-white)" src/renderer/components/ClipCreator.tsx` → `0`.
`grep -rn "└" src/renderer/components` → only `Timeline.tsx` (select and lanes), `ClipCreator.tsx`, `CategoryManager.tsx`.
`npx tsc --noEmit -p .` → exit 0.

#### Step 2.3: The approved default palette

`src/main/database.ts`:
1. Seed (`874-899`): set each `color` to the palette table in "Target design".
2. Repalette (`832-848`): a preset row may still hold either earlier default.
   Change the tuple to `[name, oldColors: string[], newColor]` and list both
   generations, uppercase:
   `["Offense", ["#FF5722", "#B15F43"], "#9947A0"]`, `["Pick & Roll", ["#FF7043", "#A94EBC"], "#DF5D9F"]`,
   `["Isolation", ["#FF8A65", "#3B7B9B"], "#B477AC"]`, `["Fast Break", ["#FFAB91", "#5D7E30"], "#776CD0"]`,
   `["Post Up", ["#FFCCBC", "#BC4E85"], "#945665"]`, `["Defense", ["#2196F3", "#4075BF"], "#148EF1"]`,
   `["Man-to-Man", ["#42A5F5", "#1C9C71"], "#3593C9"]`, `["Zone Defense", ["#64B5F6", "#826BC7"], "#656392"]`,
   `["Press", ["#90CAF9", "#947538"], "#0B7E8C"]`, `["Transition", ["#4CAF50", "#3B9B3B"], "#1E5CF5"]`,
   `["Rebounding", ["#9C27B0", "#A144E4"], "#73972B"]`, `["Offensive Rebound", ["#AB47BC", "#D06125"], "#489A7B"]`,
   `["Defensive Rebound", ["#BA68C8", "#D4355D"], "#5C6F35"]`, `["Turnovers", ["#F44336", "#D926BB"], "#E05E6B"]`,
   `["Special Plays", ["#FFC107", "#8F8F14"], "#9D810C"]`.
   Loop: for each old colour run the existing statement. Keep the comment and
   add one line: projects keep their colours; only untouched preset rows move.
3. `CategoryManager.tsx:28-44` `colorPresets`: the 15 hexes and swatch names
   from the palette table, in table order. Update the comment above it to the
   ledger's facts: every pair ≥ ΔE 25.3 (CIE76), every colour ≥ 3:1 on ink
   `#1B1813` and paper `#F6F2EA`, none within ΔE 35 of rust or 28 of orange
   and the greys. `DEFAULT_CATEGORY_COLOR` stays `#7F7F7F`.

**Verify**: `grep -c "#9947A0" src/main/database.ts` → `2` (seed + repalette);
`grep -c "#9947A0" src/renderer/components/CategoryManager.tsx` → `1`;
`grep -niE "B15F43|A94EBC|3B7B9B|5D7E30|BC4E85|4075BF|1C9C71|826BC7|947538|3B9B3B|A144E4|D06125|D4355D|D926BB|8F8F14" src/renderer/components/CategoryManager.tsx` → no output.
`npm run build`, then `sh /private/tmp/bva-049/tools/seed.sh /private/tmp/bva-049/run`, then
`sqlite3 /private/tmp/bva-049/run/clip-cutter.db "select category_name, color from category_presets where preset_name='Basketball' order by sort_order"`
→ the 15 new hexes (fresh seed). `sqlite3 … "select count(*) from categories where upper(color)='#9947A0'"` → `0`
(the fixture project kept its September colours).
Repalette check: `sqlite3 … "update category_presets set color='#B15F43' where category_name='Offense'; update category_presets set color='#FF7043' where category_name='Pick & Roll'; update category_presets set color='#123456' where category_name='Isolation'"`,
launch the app once and quit it, then the Offense and Pick & Roll rows read
`#9947A0` and `#DF5D9F`, and Isolation still reads `#123456` (a coach's own colour survives).

#### Step 2.4: "Cut" becomes "Discard"

- `statusCut` values: en `"Discard"`, pt `"Descartar"`. The other nine already
  mean discard; leave them. Do not rename the key.
- `constants.ts:9`: `["keep", "review", "cut"]` (the ledger's order: Keep / Review / Discard).
  Update the doc comment.

**Verify**: `grep -c '"statusCut": "Discard"' src/i18n/locales/en.json` → `1`;
`grep -rn '"Cut"' src/i18n/locales/en.json` → no output; `npm run lint:locales` → exit 0.

#### Step 2.5: Build, test, screenshots

**Verify**: `npm run build` → exit 0; `npm test` → `ℹ fail 0`.

Screenshots (`<S>` = 2), both themes: `library-cards` (Clip Library, Cards),
`library-table` (Table view), `bottom-list-wide` (List width Wide, so the
category and status columns show), and in dark only `palette` (create a new
project "Palette check" from the long fixture video, load the Basketball
preset, open Settings → Categories). Expect: tags as square + "Offense ›
Pick & Roll" with a muted parent, no filled chips in the workspace,
"Discard" where "Cut" was, the new swatches with names.

### Stage 3 · Workspace (`03-rebrand-workspace`)

The largest stage. Build each block of "Target design › Workspace" in place,
restyling the existing components; do not rewrite them from the mock.

#### Step 3.1: Pure helpers with tests

Create, each with a `.test.mts` next to it (pattern in "Repo conventions"),
each importing nothing at runtime:

1. `src/renderer/utils/keycaps.ts`
   ```ts
   export type Modifier = "mod" | "alt" | "shift";
   export const isMacPlatform = (platform: string): boolean => /^mac/i.test(platform);
   /** "⌘←" on macOS, "Ctrl+←" elsewhere. "Space" stays a word. */
   export function keycapLabel(mods: Modifier[], key: string, mac: boolean): string;
   export const TRANSPORT_KEYS: Record<
     "play" | "back1m" | "back30s" | "back5s" | "backFrame" | "fwdFrame" | "fwd5s" | "fwd30s" | "fwd1m",
     { mods: Modifier[]; key: string }
   >; // play: Space; back1m: mod+←; back30s: alt+←; back5s: ←; backFrame: shift+←; mirrored with →
   ```
   mac glyphs: mod `⌘`, alt `⌥`, shift `⇧`; elsewhere `Ctrl+`, `Alt+`, `Shift+`.
   Tests: every transport key on mac and on Windows; `isMacPlatform("MacIntel")`, `("Win32")`, `("Linux x86_64")`.
2. `src/renderer/utils/marking.ts`
   ```ts
   export type MarkPhase = "idle" | "marking" | "marked";
   export function markPhase(markIn: number | null, markOut: number | null): MarkPhase; // in null → idle; out null → marking; both → marked
   export function liveDuration(markIn: number | null, markOut: number | null, current: number): number | null; // marking: max(0, current - in); marked: out - in; idle: null
   export function markedRegion(markIn: number | null, markOut: number | null, current: number): { start: number; end: number } | null; // marking: [in, max(in, current)]; marked: [in, out]
   ```
   Tests: each phase; playhead before In while marking gives 0 and an empty region; Out without In is idle.
3. `src/renderer/utils/timelineLanes.ts`
   ```ts
   export interface LaneCategory { id: number; name: string; color: string; children?: LaneCategory[] }
   export interface LaneClip { id: number; categoryIds: number[] }
   export interface Lane { category: LaneCategory; parentId: number | null; ownClipIds: number[]; childClipIds: number[]; count: number }
   /** `family` is `categoryFamily(categories)` from clipFilters.ts, computed by the caller. */
   export function buildLanes(categories: LaneCategory[], clips: LaneClip[], family: Map<number, Set<number>>): Lane[];
   ```
   One lane per category in order, each parent followed by its children,
   **including empty ones**. `ownClipIds`: clips tagged with that id.
   `childClipIds` (parents only): clips tagged with a child and not with the
   parent itself. `count`: parents `own ∪ children` counted once per clip;
   children their own. Tests: the roll-up ("Offense (3)" from one clip on each
   of three children), a clip tagged with parent and child counts once, an
   empty child lane exists with count 0, order is parent then children.
   The roll-up uses the caller's `categoryFamily(...)` result (the same
   "a parent owns its subcategories' clips" rule as the library filter,
   `clipFilters.ts:52`): a parent's count is the clips whose ids intersect
   `family.get(parent.id)`. It is passed in, not imported, because a tested
   module may not import another module at runtime (see "Repo conventions").
   The tests build the `Map` by hand.

**Verify**: `npm test` → `ℹ fail 0`, and `ℹ pass` is at least 15 higher than at the end of Stage 2.

#### Step 3.2: Locale strings

Add or change in **all 11** files (en and pt given; translate the other
nine, matching register, keeping `{{…}}` and `<key>…</key>` intact):

| Key | en | pt | Kind |
|---|---|---|---|
| `app.hints.markKeys` | `Press <key>{{markIn}}</key> to mark the start of a clip, {{markOut}} to mark the end.` | `Prime <key>{{markIn}}</key> para marcar o início de um clip, {{markOut}} para marcar o fim.` (the file's current wording plus the tag) | value change |
| `app.hints.markOutNext` | `Press <key>{{markOut}}</key> where the play ends.` | `Prime <key>{{markOut}}</key> onde a jogada termina.` | value change |
| `app.telestration.onScreen` | `Drawings on screen:` | `Desenhos no ecrã:` | new |
| `app.telestration.drawShort` | `Draw` | `Desenhar` | new |
| `app.library.searchPlaceholder` | `Search library` | `Pesquisar na biblioteca` | value change |
| `app.timeline.search` | `Filter this list` | `Filtrar esta lista` | value change |
| `app.timeline.legendButton` | `Timeline legend` | `Legenda da linha temporal` | new |
| `app.timeline.legendChildClip` | `A subcategory's clip, on its parent lane` | `Clipe de uma subcategoria, na faixa da categoria principal` | new |
| `app.timeline.legendMarked` | `The clip being cut` | `O clipe que estás a cortar` | new |

The empty-well shortcut list (Step 3.9) reuses the existing
`app.shortcuts.seek5s` ("Seek 5 seconds"); no new key for it.

Key deletions happen in the step that removes the last caller, not here:
`app.timeline.duration` and `app.timeline.currentTime` at the end of Step
3.10, `app.clips.clipsSummary` (one plain key in every locale, no plural
forms; en `"{{count}} clips"`) at the end of Step 3.11.

Add one check to `scripts/lint-locales.mjs`, next to the placeholder check:
the count of `<key>` and of `</key>` must equal en.json's for that key
(`fail(loc, key, "tags differ from en.json")`). A lost tag would print raw
markup.

**Verify**: `npm run lint:locales` → exit 0. `grep -c "<key>" src/i18n/locales/*.json` → `2` per file.

#### Step 3.3: `Keycap` and `StatusControl` components

- `src/renderer/components/Keycap.tsx`: props `{ label?: string; children?: React.ReactNode }`.
  The text is `label` when given, else `children` (`<Trans>` injects the
  interpolated key as a string child). It renders `<kbd className={styles.keycap}>`
  and walks the string character by character: each of `⌘ ⌥ ⇧` goes in a
  `<span className={styles.glyph}>`, everything else stays in the kbd's Plex
  Mono. "Ctrl+←", "Alt+←", "Shift+←" contain no glyph and render as one
  plain string. Call sites pass `label={keycapLabel(...)}`.
  CSS: `display:inline-flex; align-items:center; height:18px; padding:0 5px; border:1px solid var(--border-color-hover); font-family:var(--font-mono); font-size:var(--font-size-2xs); color:var(--text-secondary); line-height:1;`
  inside a hint `color: var(--text-primary)`. Modifier glyphs `⌘ ⌥ ⇧` render
  from the system face (PRODUCTION Finish: in Plex Mono at 11px they look
  like ◇): wrap them in `<span className={styles.glyph}>` with
  `font-family: -apple-system, "Segoe UI Symbol", system-ui, sans-serif; font-size: 12px`.
- `src/renderer/utils/constants.ts`: add
  `export const STATUS_GLYPH: Record<ClipStatus, string> = { keep: "✓", review: "?", cut: "⊘" };`
- `src/renderer/components/StatusControl.tsx`:
  ```tsx
  interface StatusControlProps { status: ClipStatus | null; onChange: (s: ClipStatus | null) => void; label: string }
  ```
  Renders a 20px-high hairline frame: glyph span (`aria-hidden`), a native
  `<select>` with `appearance: none` (options: None, then `CLIP_STATUSES`
  labels; `aria-label={label}`), and a chevron. Discard's glyph and word in
  `var(--text-tertiary)`. A native select keeps keyboard and screen-reader
  behaviour without a new menu.
  Use it in `ClipTable.tsx:479-498` (replace the bare select) and on cards
  (Step 3.11), both calling the existing update path.
- `src/renderer/components/Chevron.tsx`: the one chevron used by every
  select-like control in this plan (game select, drawings button, status
  control, Export Clips, sort): `<span className={className} aria-hidden="true"><svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1 1l4 4 4-4"/></svg></span>`.
  A native `<select>` gets `appearance: none` and a `<Chevron>` sibling
  positioned over its right edge with `pointer-events: none`. No CSS
  background-image chevrons.

**Verify**: `npx tsc --noEmit -p .` → exit 0.

#### Step 3.4: Header

In `App.tsx`:
- Title: `currentProject ? currentProject.name : t("app.title")`, with
  `className={styles.title}` (Space Grotesk 700 18, `text-overflow: ellipsis`,
  `max-width: 320px`, `title` attribute with the full name). The `<h1>` keeps
  the mark.
- Layout group: delete `PresetDiagram` (`App.tsx:69-90`) and its use (848);
  delete `.presetRegion` CSS. Restyle `.layoutPresets` as "Target design ›
  Workspace" item 1: no frame; caption `.layoutPresetsCaption` visible (Plex
  Mono 11, text-2) followed by a 1×18px `--border-color-hover` rule; `.presetBtn`
  full header height, transparent, text-2; `.presetBtnActive` 600 weight,
  `--text-primary`, `border-bottom: 2px solid var(--text-primary)`; edited dot
  5px `--text-secondary`. Keep `aria-pressed`, the edited `aria-label` and the
  restore title exactly.
- Actions: insert 1px × 20px `--border-color` dividers after Select Project and
  after the panel toggles; Stats and Settings become text buttons **without**
  their FontAwesome icons (no fill, text-2, hover raised-2); `?` stays a
  labelled icon button showing a Plex Mono "?" in place of `faQuestionCircle`.
  Remove `faChartColumn`, `faCog` and `faQuestionCircle` from the import only
  if `grep -n "faChartColumn\|faCog\|faQuestionCircle" src/renderer/App.tsx`
  shows no other use.

**Verify**: `grep -c "PresetDiagram" src/renderer/App.tsx` → `0`; `grep -c "app.layout.restoreHint" src/renderer/App.tsx` → `1`.

#### Step 3.5: Game recording band

`App.tsx:932-951` and `.gamePicker` CSS: a 36px band with a bottom hairline;
the label as a micro-label; the select borderless, Plex Mono 13,
`appearance: none`, with a `<Chevron>` sibling (Step 3.3); "Add game" as a
text button with a `+` icon pushed right
(`margin-left: auto`). Same elements and handlers.

#### Step 3.6: Transport

In `VideoPlayer.tsx:1075-1370`:
- Skip buttons: drop the FontAwesome step icons; text "−1m" "−30s" "−5s"
  and "+5s" "+30s" "+1m" (use `−` for minus). Frame buttons become text
  "−1f" / "+1f". Each control is a column: the button, then
  `<Keycap label={keycapLabel(TRANSPORT_KEYS.x.mods, TRANSPORT_KEYS.x.key, mac)} />`
  4px below. Under play: "Space". `const mac = isMacPlatform(navigator.platform)`
  once at module level. Keep every `title`, and add `aria-label` equal to the
  title on the skip buttons (the visible "−5s" is a poor name).
- `timeDisplay`: current time Plex Mono 500 20px `--text-primary`, then
  `/ {total}` in `--text-tertiary` 13px.
- Speed button: text `{playbackRate}x` only (drop `faGaugeHigh`), keep its title.
- Drawings-replay button (1297-1314): hairline frame, text
  `{t("app.telestration.onScreen")}` then `<span className={styles.monoValue}>{replayLabel}</span>`
  and a chevron; drop `faClapperboard`; `aria-label={`${t("app.telestration.onScreen")} ${replayLabel}`}`;
  keep `aria-expanded`, the menu, its heading and options unchanged.
- Draw toggle (1358-1369): visible label `t("app.telestration.drawShort")`
  plus a marker-stroke SVG (a 16px slanted marker: `<path d="M3 13l2.5-.5 7-7-2-2-7 7z"/><path d="M2 15h6"/>`,
  stroke currentColor); keep `aria-label={t("app.telestration.draw")}` and
  `aria-pressed`. Pressed state: raised-2 fill, `--text-primary`.
- Restyle `.skipButton`, `.frameButton`, `.speedButton`, `.playButton` per the
  System buttons (32px, no radius, transparent, text-2, hover raised-2, focus
  ring). Drop the `skipButtonLarge` / `skipButtonMedium` classes from the four
  buttons (`VideoPlayer.tsx:1090,1101,1154,1165`); then
  `grep -rn "skipButtonLarge\|skipButtonMedium" src/renderer/components` prints
  nothing, so delete both rules (`VideoPlayer.module.css:238-249`).

#### Step 3.7: Scrub bar

`VideoPlayer.tsx:933-1073` and CSS:
- `.progressTrack`: 2px high (hit area: keep the invisible range input at
  16px over it), `background: var(--track)`; no hover growth.
- Add a playhead element: 12px circle `--text-primary` at the current
  percentage, `pointer-events: none`.
- Marked region: use `markedRegion(markInTime, markOutTime, currentTime)` from
  `marking.ts` so it shows **while marking** too, not only when both marks
  exist; fill `var(--color-accent-fill)`; a 2px `var(--color-accent)` rule at its left edge.
- Mark In indicator: a `[` bracket (8×12, 2px accent strokes) at In with
  `title` and click-to-jump kept; Mark Out a `]` at Out. Delete the 4px bars.
- "In" tick (PRODUCTION polish, owner call): above the `[` at the Mark In
  time, a micro-label `t("app.video.inTick")` (Plex Mono 11, `var(--color-accent)`,
  centred on the bracket, `aria-hidden="true"`; the bracket's `title` already
  names the time), shown whenever Mark In is set. New key in all 11 locales:
  `app.video.inTick` en "In", pt "Início".
- Saved drawings (`.annotationMarker`): move under the track (`top: 8px`),
  draw as an 8px diamond (rotated square, `--text-secondary`, 1px
  `--bg-primary` outline). Keep their hover menu, timing editor, delete button
  and labels exactly.

#### Step 3.8: Mark band and hints

`VideoPlayer.tsx:1372-1437`:
- Delete the two `ContextualHint` usages (1372-1389). The mark band carries
  the hint now. Keep `showFirstVideoHint` only if something else reads it;
  otherwise delete the state and its setter (`grep -n "showFirstVideoHint" src/renderer/components/VideoPlayer.tsx`).
  `ContextualHint.tsx` stays: `ClipLibrary.tsx:731` (`first-clip`) and `:739`
  (`first-export`) still use it. (The donation nudge is not a ContextualHint
  today; it is an info toast with an action, `ClipLibrary.tsx:118-121`.
  Stage 7 moves it into this band.) Restyle the band per System "Hint band"
  (36px, text-2, no lightbulb colour, hairline bottom) in `ContextualHint.module.css`.
- Mark In button: a 12px `[` SVG icon in place of `faLocationPin`; label unchanged.
- Middle, by `markPhase(markInTime, markOutTime)`:
  - `idle`: `<p className={styles.markHint}><Trans i18nKey="app.hints.markKeys" values={{ markIn: keyBindings.markInKey.toUpperCase(), markOut: keyBindings.markOutKey.toUpperCase() }} components={{ key: <Keycap /> }} /></p>`
    (the same values the current hint passes, `VideoPlayer.tsx:1375-1378`; there is no `key()` helper).
  - `marking`: readout `<span role="status">` with `{t("app.video.markIn")}:` (meta)
    `{formatTime(markInTime)}` (accent, 500) and `{t("app.clips.creator.duration")}:`
    (meta) `{formatTime(liveDuration(...))}` (accent, 500), then
    `<Trans i18nKey="app.hints.markOutNext" values={{ markOut: keyBindings.markOutKey.toUpperCase() }} components={{ key: <Keycap /> }} />`.
  - `marked`: readout In, Out and Duration (values accent), no hint.
  Readout in Plex Mono 12. Import `Trans` from `react-i18next`.
- Mark Out button: a `]` icon; accent fill (Stage 1).
- Clear Marks: drop `faTrash`; text button, `--text-secondary`, hover
  raised-2; never red. Keep `disabled` and "(Esc)".
- Remove `getMarkedDuration` if unused afterwards.

**Verify**: `grep -c "ContextualHint" src/renderer/components/VideoPlayer.tsx` → `0`;
`grep -c "<Trans" src/renderer/components/VideoPlayer.tsx` → `2` or more.

#### Step 3.9: The empty-video placeholder bug

`VideoPlayer.tsx:827-848`: replace the shortcut list rows with keycaps and
the true behaviour:
- `Space` · `t("app.video.playPause")`
- `{markInKey}` · `t("app.video.markInPoint")`, `{markOutKey}` · `t("app.video.markOutPoint")`
- `Esc` · `t("app.buttons.clearMarks")`
- `←` `→` · `t("app.shortcuts.seek5s")` (existing key, "Seek 5 seconds")
- `⇧←` `⇧→` (or `Shift+←` `Shift+→` off macOS, via `keycapLabel`) · `t("app.video.previousNextFrame")` ("Step one frame")

**Verify**: `grep -n "previousNextFrame" src/renderer/components/VideoPlayer.tsx` → one line, and that line's keycaps use `shift`.

#### Step 3.10: Timeline

`Timeline.tsx`:
- Props: add `markInTime: number | null; markOutTime: number | null;` and pass
  them from `App.tsx:998-1007`.
- Bottom-list controls (358-428): row 1 search (placeholder and
  `aria-label` now "Filter this list") and the category select; row 2 "List
  width" micro-label + segmented (System segmented: selected raised-2,
  `--text-primary`, 500; no outer box).
- Panel header (468-494): delete the `timelineInfo` block (469-476) and its
  CSS. Keep the zoom slider (Stage 4 replaces it). Add at the right, after a
  1×16px hair divider, the hairline "Legend" button
  (`{t("app.timeline.legend")}`, `aria-label={t("app.timeline.legendButton")}`,
  `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls="tl-legend"`).
  It toggles `<div id="tl-legend" role="dialog" tabIndex={-1} aria-label={t("app.timeline.legendButton")}>`
  (raised, 1px rule, no shadow), positioned absolutely **below the key**,
  right-aligned to it, `z-index: var(--z-popover)`, with four rows, each a
  drawn swatch and text: selected clip (`app.timeline.selectedClip`, a 1px
  `--text` outline box), child clip on parent lane (`legendChildClip`, an
  outline tick), current position (`currentPosition`, the playhead line), the
  clip being cut (`legendMarked`, accent fill with the In rule). On open, move
  focus into the popover (`popoverRef.current.focus()` after render). Close
  with `useDismissableMenu(open, close, [buttonRef, popoverRef])` (outside
  click or Escape); Escape and outside click return focus to the Legend
  button; toggling closed with the button itself leaves focus on the button
  (it already has it). Delete the footer legend (582-599) and its CSS.
- Lanes (143-175, 514-577): replace `organizeCategories` with
  `buildLanes(categories, filteredClips.map(c => ({ id: c.id, categoryIds: parseIds(c.categories) })), family)`
  (`family` already exists at `Timeline.tsx:85-88`). One lane per category
  always renders whatever the bottom-list search or category filter; the clip
  blocks, ticks and counts follow the filter (they are built from
  `filteredClips`, as the blocks are today). The lane label column becomes the System's
  176px (it is 160px at `Timeline.module.css:779-784`; see the geometry
  bullet below). Each lane: label column = colour marker
  (keep the cycling `markerShape` classes, the second signal for colour-blind
  coaches), `└ ` + name for children, `({lane.count})`. Blocks for
  `ownClipIds` (12px high, category colour); for `childClipIds` an outline tick
  (`border: 1px solid <parent colour>`, transparent fill, same height).
  Selected clip: `outline: 1px solid var(--text-primary); outline-offset: 1px`
  (not red). Clicking a tick behaves like clicking that clip's block.
- Playhead (566-573): 1px `--text-primary` line with a 9px round head;
  `.timeIndicatorHandle` no longer `--color-danger`.
- One geometry for ruler and lanes. Today they disagree: `.timelineRuler`
  spans the whole wrapper with 16px padding (`Timeline.module.css:410-417`)
  while each lane's `.trackTimeline` sits after the 160px label with 16px
  margins (`:510-518`), so a ruler time and a lane time at the same
  percentage land at different x. Fix: define `--lane-label: 176px` on
  `.timeline`; `.trackLabelSticky` width and min-width `var(--lane-label)`;
  `.trackTimeline` `margin: 0`; the ruler becomes a row of a sticky left cell
  (`width: var(--lane-label)`, same sticky rules as `.trackLabelSticky`; empty
  in this stage, Stage 4 puts "Zoomed in to mark" in it) plus a `position:
  relative; flex: 1` ruler track with no padding that holds the marks. Ruler
  marks and lane blocks then share `percentOf` against the same track width.
- Marked region: one absolutely positioned element inside
  `.timelineContentWrapper` (give it `position: relative`) spanning ruler and
  lanes (`top: 0; bottom: 0`, `pointer-events: none`), from
  `markedRegion(markInTime, markOutTime, currentTime)`, placed with
  `left: calc(var(--lane-label) + (100% - var(--lane-label)) * <start / duration>)` and
  `width: calc((100% - var(--lane-label)) * <(end - start) / duration>)`;
  `background: var(--color-accent-fill); border-left: 2px solid var(--color-accent)`.
  Stacking: the overlay sits above the lane blocks and below the sticky label
  column: blocks `z-index: 1`, overlay `z-index: 5`, `.trackLabelSticky`
  stays at its `z-index: 20` (`Timeline.module.css:782`).
- Status column (346-347): `<span>{STATUS_GLYPH[s]} {t(statusLabelKey(s))}</span>`,
  Discard in `--text-tertiary`.
- Light theme selected list row: raised-2 plus `box-shadow: inset 2px 0 0 var(--text-primary)` (token-driven, so the dark theme gets the paper rule too, which the board shows).

Then, with the `timelineInfo` block gone: `grep -rn "app.timeline.duration\"\|app.timeline.currentTime" src/renderer`
prints nothing, so delete `duration` and `currentTime` from the `timeline`
object in all 11 locale files (leave `durationHeader`).

**Verify**: `grep -c "organizeCategories\|timelineInfo\|timelineFooter" src/renderer/components/Timeline.tsx` → `0`;
`grep -c "var(--color-danger)" src/renderer/components/Timeline.tsx src/renderer/styles/Timeline.module.css` → `0` for both;
`npm run lint:locales` → exit 0.

#### Step 3.11: Clip Library header, cards, filter bar

`ClipLibrary.tsx`:
- Header (552-565): `<h3>` "Clip Library" (drop the film icon) + a micro-label
  with `t("app.clips.filter.summary", { shown, total, duration })` computed here
  with `summarize(filteredClips, clips.length)` and `formatDuration`; delete the
  project name block and `clipsSummary`. Export Clips: hairline secondary
  button (`.exportBtn` no fill, 1px `--border-color-hover`, `--text-primary`)
  with its chevron; menu unchanged.
- Row of Present / Open Clips Folder / Share project as text buttons with
  icons (labels already exist). Cards / Table segmented on its own row at the
  right (System segmented style).
- Cards (792-950): ruled rows (bottom hairline, no frame); delete the
  created-date span and the `faCalendar` import if unused; metadata line:
  quarter (if set) and `formatTime(clip.start_time)` in Plex Mono 12, then
  `<StatusControl status={clip.status ?? null} label={t("app.clips.table.columnStatus")} onChange={s => void handleUpdateClip(clip.id, { status: s })} />`.
  Actions (jump, play, delete) icon buttons 28×28; visible on the card's
  `:hover` and `:focus-within` (`opacity` 0 → 1). Cards have no selected
  state in the app (`plans/README.md` "Noticed, not planned"), so do not add
  one. Jump and Delete keep their `aria-label`s; the Play button drops its
  visible "Play" text and gets `aria-label={t("app.clips.playClip")}` (it has
  only a `title` today, `ClipLibrary.tsx:932-935`).
- `ClipFilterBar.tsx`: delete the summary render (407-412); if the
  `shownClips` prop has no other use, remove it from the props and from the
  call site in ClipLibrary.
- Then `grep -rn "clipsSummary" src/renderer` prints nothing, so delete the
  single `clipsSummary` key from the `clips` object in all 11 locale files.

**Verify**: `grep -c "clipsSummary" src/renderer/components/ClipLibrary.tsx` → `0`; `grep -c "clipsSummary" src/i18n/locales/*.json` → `0` each;
`grep -c "filter.summary" src/renderer/components/ClipLibrary.tsx` → `1`;
`grep -c "filter.summary" src/renderer/components/ClipFilterBar.tsx` → `0`.

#### Step 3.12: Resize handles

`App.tsx:989-995` and `1025-1031`, CSS `.resizeHandle` (265-313),
`.sideResizeHandle` (176-224): the hit area stays 8px on the band's inner
edge; draw the System grip centred (bottom: 32×7, side: 7×32; raised-2 fill,
1px rule, three 3×1px `--text-secondary` lines); hover `--border-color-hover`
and `cursor: row-resize`/`col-resize`; dragging 2px `--text-primary`. Add
`role="separator"`, `aria-orientation` (`horizontal` for the bottom handle,
`vertical` for the side one), `tabIndex={0}`, `aria-label` = the existing
`app.buttons.resizeTimeline` / `resizeClips`, `aria-valuenow` = the current
`bottomPanelHeight` / `sidePanelWidth`, `aria-valuemin` `BOTTOM_MIN` / `SIDE_MIN`,
`aria-valuemax` `BOTTOM_MAX` / `SIDE_MAX`, and ArrowUp/Down
(bottom) or ArrowLeft/Right (side) to move 16px within the same clamps as the
drag, saving the pref and calling `markLayoutEdited()` like a drag does. Use
the existing constants, do not retype the numbers: `import { SIDE_MIN, SIDE_MAX, BOTTOM_MIN, BOTTOM_MAX } from "./utils/layoutPresets";`
(`layoutPresets.ts:23-24`, already "the panel drag limits"); the
`aria-valuemin` / `aria-valuemax` above come from the same constants.

#### Step 3.13: Build, test, screenshots

**Verify**: `npm run build` → exit 0; `npm test` → `ℹ fail 0`.

Screenshots (`<S>` = 3), both themes unless noted: `marking` (Tag preset
applied, seek 2162, Z, seek 2180), `marked` (then M, close the Create Clip
modal with Escape inside it so marks stay; if Escape clears marks, capture
with the modal open instead), `idle` (Esc), `legend` (dark, Legend open),
`empty-well` (dark: close the selector with no project open), `hover-card`
(dark: `cdp.mjs 9222 move` over the third card). Compare `marking` against
`final-renders/Final-Workspace-Dark.png` and `-Light.png` and list differences.
Check at 1280×800 in `de` and `el`: header on one line, transport on one line or
wrapping without overlap.

### Stage 4 · Timeline zoom while marking (`04-rebrand-mark-zoom`)

Precondition: `grep -n "markInTime" src/renderer/components/Timeline.tsx`
shows the Stage 3 prop. If not, STOP.

#### Step 4.1: `timelineZoom.ts`, test first

**Geometry** (after Stage 3 aligned ruler and lanes). All widths in CSS px:

- `viewportPx` = `clientWidth` of `.timelineScrollContainer`.
- `labelPx` = the sticky label column, **measured at runtime**:
  `labelRef.current.getBoundingClientRect().width` on the ruler's sticky left
  cell (always rendered, so it exists with zero lanes). Expect 176.
- `contentPx(zoom) = zoom × viewportPx` (the wrapper's `width: zoom × 100%`).
- `trackPx(zoom) = contentPx(zoom) − labelPx` (the area `percentOf` positions resolve against).
- `pxPerSecond(zoom) = trackPx(zoom) / duration`.
- A time `t` sits at content x = `labelPx + t × pxPerSecond`. The sticky label
  covers the viewport's first `labelPx`, so the visible track window is
  content x in `[scrollLeft + labelPx, scrollLeft + viewportPx]`.

Create `src/renderer/utils/timelineZoom.ts` (no runtime imports; phases are
plain strings matching `marking.ts`):

```ts
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 120;
export const MARK_TARGET_PX = 70;      // ledger: "the region is at least ~70px"
export const MARK_TARGET_SECONDS = 15; // a typical play: 15 s must span 70 px
export const ZOOM_STEPS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 120];

export interface Geometry { duration: number; viewportPx: number; labelPx: number }
export function pxPerSecond(g: Geometry, zoom: number): number;      // (zoom * viewportPx - labelPx) / duration
/** Smallest zoom with pxPerSecond >= 70/15, never below `current`, clamped to [1, 120]. Invalid geometry returns `current`. */
export function markingZoom(g: Geometry, current: number): number;  // max(current, ((70/15) * duration + labelPx) / viewportPx)
/** scrollLeft that puts `time` at 40% of the visible track window, clamped to [0, contentPx - viewportPx]. */
export function scrollToTime(g: Geometry, zoom: number, time: number): number; // time * pps - 0.4 * (viewportPx - labelPx)
/** Keeps a moving playhead visible: unchanged while its position in the visible window is within [10%, 85%], else scrollToTime. */
export function followScroll(g: Geometry, zoom: number, time: number, scrollLeft: number): number;
/** The visible time range, for the Whole game box: [scrollLeft / pps, (scrollLeft + viewportPx - labelPx) / pps], clamped to [0, duration]. */
export function visibleRange(g: Geometry, zoom: number, scrollLeft: number): { start: number; end: number };
export type Phase = "idle" | "marking" | "marked";
/** "enter" on idle→marking and marked→marking; "exit" on marking→marked and marking→idle; else null. */
export function zoomTransition(prev: Phase, next: Phase): "enter" | "exit" | null;
/** Previous / next entry of ZOOM_STEPS from any zoom value (for − and +). */
export function stepZoom(current: number, direction: -1 | 1): number;
/** Ruler ticks: a "nice" interval from [1,2,5,10,15,30,60,120,300,600,900,1800,3600] s with at least 100 px between ticks at this zoom. */
export function rulerTicks(g: Geometry, zoom: number): { interval: number; times: number[] };
```

Tests in `timelineZoom.test.mts` with `g = { duration: 5139, viewportPx: 790, labelPx: 176 }`
(the fixture with the Tag preset at 1440×900): `markingZoom(g, 1)` ≈ 30.6
(within 0.5) and `pxPerSecond(g, that) * 15` ≥ 70; never below `current`;
clamped at 120 for a 10-hour video; returns `current` for duration 0, NaN, or
`viewportPx <= labelPx`. `scrollToTime` puts the time at 40% of the visible
window and clamps at both ends; `followScroll` unchanged inside the band and
moves outside it; `visibleRange` at zoom 1 is `[0, 5139]`; `zoomTransition`
for all 9 pairs; `stepZoom` from 1 down stays 1, from 30.6 up gives 32, down
gives 24; `rulerTicks(g, 1).interval` 900 and at 30.6 it is 30.

**Verify**: `npm test` → `ℹ fail 0`, at least 12 more passing.

#### Step 4.2: Zoom behaviour in `Timeline.tsx`

- Refs: `scrollRef` on `.timelineScrollContainer`, `labelRef` on the ruler's
  sticky left cell (Stage 3). Build `Geometry` from them at the moment of use;
  re-measure on every use (the side panel and presets change the width).
- State, all in `Timeline` (in memory; zoom has never been persisted and
  still is not): `zoomLevel` (exists), `autoZoom: { prevZoom: number; prevScroll: number } | null`,
  `scrollLeft` (from `onScroll`, for the overview box). Keep the previous phase
  in a ref (`prevPhaseRef`), initialised to the phase at mount.
- Effect on `[markInTime, markOutTime]`: `next = markPhase(markInTime, markOutTime)`
  (import from `../utils/marking`; this is component code, not a test), then
  `zoomTransition(prevPhaseRef.current, next)`:
  - `enter`: if `autoZoom` is null, save `{ prevZoom: zoomLevel, prevScroll: scrollRef.current.scrollLeft }`
    (when it is already set, keep the original values so the coach still
    returns to the zoom from before the first Z). Set `markingZoom(g, zoomLevel)`,
    then set `scrollLeft = scrollToTime(g, zoom, markInTime)` in a
    `useLayoutEffect` keyed on `zoomLevel` (the wrapper has its new width by
    then, and the scroll lands before paint, so there is no jump).
  - `exit`: if `autoZoom` is set, restore `zoomLevel` and then `scrollLeft`
    from it, and clear it.
  - `null` while `marking` with a different `markInTime` (Z pressed again
    while marking): re-scroll with `scrollToTime` around the new In; zoom and
    `autoZoom` unchanged.
  Then `prevPhaseRef.current = next`.
  Pressing Z after M: `App.handleMarkIn` (`App.tsx:710-716`) clears Out when
  it lies at or before the new In, so the phase goes marked→marking and the
  timeline zooms in again around the new In. If Out lies after the new In,
  the phase stays `marked` and the zoom does not change.
- While `autoZoom` is set and `currentTime` changes, set
  `scrollLeft = followScroll(g, zoomLevel, currentTime, scrollLeft)` when it differs.
- A manual zoom change (− or +) while `autoZoom` is set clears `autoZoom`
  without restoring: the coach's choice wins.
- Replace the slider (478-493) with the board's control: `role="group"`
  `aria-label={t("app.video.zoomTimeline")}`, a "−" button
  (`aria-label={t("app.timeline.zoomOut")}`, `stepZoom(z, -1)`, disabled at
  1), the value `{Math.round(zoomLevel)}x` in Plex Mono, a "+" button
  (`aria-label={t("app.timeline.zoomIn")}`, disabled at 120).
- Ruler: render `rulerTicks(g, zoomLevel).times` (label `formatTime`), not
  `11 × zoom` even fractions. While `autoZoom` is set, the ruler's sticky
  left cell shows `t("app.timeline.zoomedToMark")` as a micro-label with `role="status"`.
- Duration tab: while marking, on the ruler from In to the playhead, an
  accent box (`var(--color-accent)` background, `var(--on-accent)` text,
  Plex Mono 11, `min-width` so "0:18" fits) showing
  `formatDuration(liveDuration(...))`. When marked, it spans In to Out.
- "Whole game" overview (owner call: build it, read-only), shown when
  `zoomLevel > 1`: in the panel header, a micro-label
  `t("app.timeline.wholeGame")` and a strip (a 1px `--border-color-hover`
  rule; one 2×7px tick per clip at `start / duration` in its first category's
  colour, `DEFAULT_CATEGORY_COLOR` if none; a box with a 1px `--text-primary`
  outline from `visibleRange().start / duration` to `.end / duration`).
  `aria-hidden="true"`, no pointer handlers.
- New strings in all 11 locales: `app.timeline.zoomedToMark` "Zoomed in to
  mark" / pt "Ampliado para marcar"; `app.timeline.wholeGame` "Whole game" /
  "Jogo inteiro"; `app.timeline.zoomOut` "Zoom out" / "Reduzir";
  `app.timeline.zoomIn` "Zoom in" / "Ampliar".

**Verify**: `grep -c 'type="range"' src/renderer/components/Timeline.tsx` → `0`;
`grep -c "markingZoom\|rulerTicks\|visibleRange" src/renderer/components/Timeline.tsx` → `3` or more;
`npm run lint:locales` → exit 0.

#### Step 4.3: Build, test, screenshots, behaviour check

**Verify**: `npm run build` → exit 0; `npm test` → `ℹ fail 0`.

Behaviour over CDP (record results in the PR):
1. Open the project, set zoom to 1, seek 2162, press Z: the "Nx" readout
   shows about 30x; `cdp.mjs 9222 eval` the marked-region element's width
   after seeking to 2180 → ≥ 70 (px).
2. Press Escape: zoom readout back to `1x`, scroll position back.
3. Press "+" three times (1 → 1.5 → 2 → 3, reads `3x`), press Z, press M:
   back to `3x` (close the Create Clip modal afterwards).
4. Press Z, then press "+" once, then Escape: zoom stays where "+" put it.
5. With zoom at 1: seek 2162, Z, seek 2180, M (readout back to `1x`), close
   the modal, seek 2300, Z: the readout jumps to about 30x again and the
   marked region starts at 2300.

Screenshots (`<S>` = 4), both themes: `marking` (as Stage 3) and `after-esc`.

### Stage 5 · Select Project (`05-rebrand-select-project`)

#### Step 5.1: Strings

All 11 locales:

| Key | en | pt | Kind |
|---|---|---|---|
| `app.projects.selectProjectTitle` | `Select project` | `Selecionar projeto` | new (the header button keeps `selectProject`, Title Case) |
| `app.projects.recentProjects` | `Recent projects` | `Projetos recentes` | value change |
| `app.projects.createNew` | `Create new project` | `Criar novo projeto` | value change |
| `app.projects.lastProjectTag` | `Last project` | `Último projeto` | new |
| `app.projects.locateVideoAction` | `Locate video…` | `Localizar vídeo…` | new |
| `app.projects.open` | `Open` | `Abrir` | new |
| `app.projects.youtubeDownload` | `Import` | `Importar` | value change |

Other locales: sentence case for the changed values, as each language writes
it (de capitalises nouns; that is correct German, not Title Case).
`app.projects.lastProjectOpened` and the `app.projects.projectCount_*`
plurals are deleted at the end of Step 5.3, which removes their last callers.

**Verify**: `npm run lint:locales` → exit 0.

#### Step 5.2: The locate path in `App.tsx`

Change `handleSelectProject` (`App.tsx:668`) to
`async (project: any, locate = false)`. Locate mode targets the missing
recording the badge is about (`project.video_path`, the path the selector
checked at `ProjectSelector.tsx:125-135`) and skips the existence check
entirely:

```ts
if (locate) {
  const located = await locateRecording(project.video_path, false); // no confirm: the coach pressed "Locate video…"
  if (!located) return;                                              // cancelled: stay in the selector, open nothing
  projectToUse = { ...project, video_path: located.path, video_name: located.name };
  videoPathToUse = located.path;
} else {
  // the existing body from `const videos = …` through the fallback, unchanged
}
```

`await window.electronAPI.updateProjectLastOpened(project.id)` and
`await openProject(projectToUse, videoPathToUse)` run after both branches, as
today; the `try` / `finally { setIsLoading(false) }` wraps both. Pass
`onLocateProject={(p) => handleSelectProject(p, true)}` to `<ProjectSelector>`
(`App.tsx:1234-1243`) and add the prop to `ProjectSelectorProps`.
If `handleSelectProject` no longer matches the excerpt in "Stage 5 inputs",
STOP.

#### Step 5.3: Two-pane `ProjectSelector`

Restructure `ProjectSelector.tsx` render (keep every handler, state and child
modal exactly):
- Header: `<h2 id="project-selector-title">{t("app.projects.selectProjectTitle")}</h2>`
  (drop the film icon), close button (32px, `aria-label` kept).
- Body: `display: grid; grid-template-columns: 1fr 374px;` left pane bordered
  right by a hairline.
- Left pane: loading state as today; with projects: heading
  `{t("app.projects.recentProjects")}` + `<span className={styles.projectCount}>{projects.length}</span>`;
  rows in the order loaded (most recent first). Each row keeps `role="button"`,
  `tabIndex={0}`, Enter/Space and click to open. Contents: name + rename
  pencil (with its existing `aria-expanded`) + on `index === 0` a hairline tag
  `t("app.projects.lastProjectTag")`; description line if present (kept);
  `video_name` in Plex Mono; a two-column grid `Last opened: {date}` and
  `Created: {date}` (every row uses `app.projects.lastOpened`); a missing video
  shows `⚠ {videoMissingBadge}` in a hairline box plus a text button
  `{t("app.projects.locateVideoAction")}` whose click does
  `event.stopPropagation(); onLocateProject(project)`. Right side of the row:
  the same filled primary "Open" button (`t("app.projects.open")`,
  `--color-primary` / `--on-primary`, hover `--color-primary-dark`) on every
  row, always visible on `index === 0` (class `.current`) and `opacity: 0` on
  the others until `.row:hover`, `.row:focus-within` or the button's own
  `:focus-visible` (the board's rule); then the trash button, hover and
  focus-within only, at the far end. Open buttons call
  `onSelectProject(project)` with `stopPropagation`. The rename form stays
  under its row.
- Left pane empty state: `noProjectsYet` + `noProjectsDescription` (as today).
- Right pane: three rows in one pattern (16px icon column, bold label, one
  line under it), separated by hairlines. Create new project (`onCreateNew`)
  is the second-strongest control after the filled Open (PRODUCTION polish,
  owner call): an **outlined** button filling its row's content box, 1px
  `var(--text-secondary)` border, label 600 in `--text-primary`, the `+`
  icon, hover `--bg-quaternary`; the other two rows stay plain rows.
  Then Open shared project (`handleOpenShared`) and `<YouTubeImport>`, restyled to
  the same pattern (icon, `youtubeImport` label, the disclaimer as the
  sub-line, then the input and the "Import" button). `OpenSharedProjectModal`
  and `ShareReviewModal` render exactly as today.
- CSS (`ProjectSelector.module.css`, `YouTubeImport.module.css`): modal 960px
  wide, `--bg-tertiary` (raised), 1px `--border-color-hover`, no radius, no
  shadow; scrim `var(--bg-overlay)`; title band 56px with a bottom hairline;
  rows 99px with bottom hairlines, hover raised-2 (`--bg-quaternary`);
  sentence case comes from the strings, not `text-transform`. Delete
  `.projectIcon` and its rule (the board has no row icon).
- Last, with the old meta line and count gone: search for the full key paths
  (the bare word `projectCount` would also match the new
  `styles.projectCount` class and never come back empty):
  `grep -rn "app.projects.projectCount\|app.projects.lastProjectOpened" src/renderer`
  prints nothing, so delete `lastProjectOpened` and every
  `projectCount_*` plural form (`_one`, `_other`, and `_two` / `_few` /
  `_many` where sl, sr, lt have them) from the `projects` object in all 11
  locale files.

**Verify**: `grep -c "onLocateProject" src/renderer/components/ProjectSelector.tsx` → `2` or more;
`grep -c "projectIcon\|lastProjectOpened" src/renderer/components/ProjectSelector.tsx` → `0`;
`grep -c "projectCount_\|lastProjectOpened" src/i18n/locales/*.json` → `0` for each file;
`npx tsc --noEmit -p .` → exit 0; `npm run lint:locales` → exit 0.

#### Step 5.4: The empty workspace behind the selector

- `src/renderer/components/NetKnots.tsx`: the board's knot column as a
  component, `viewBox="0 0 30 36"`, `fill="currentColor"`, rows of 1.6px
  diamonds with `fill-opacity` 1, 1, .85, .7, .55, .4 (copy the six `<path>`
  `d` values from `../marketing/rebrand-canvas/boards/Final-Select-Project.dc.html`,
  the `<svg viewBox="0 0 30 36">` element; they are geometry, not markup to
  paste around). `aria-hidden`.
- `VideoPlayer.tsx` no-video branch (817-852): centred column on
  `--bg-surround`: `<Mark size={88} />` in `var(--on-black-text-2)`, then
  `<NetKnots />` 30×36 with `margin-top: -8px`, colour `var(--on-black-knot)`;
  heading `loadVideoTitle` (`--on-black-text`), `loadVideoDescription`
  (`--on-black-text-2`), a primary button `t("app.projects.selectProject")`
  calling a new optional prop `onOpenProjects?: () => void` (App passes
  `() => setShowProjectSelector(true)`), then the shortcut list from Step 3.9.
  Drop the `faFilm` / `faKeyboard` icons there if unused afterwards.
- Motion: none needed; if you add an entrance, put it inside
  `@media (prefers-reduced-motion: no-preference)`.

**Verify**: `grep -c "NetKnots" src/renderer/components/VideoPlayer.tsx` → `2` (import + use).

#### Step 5.5: Build, test, screenshots, behaviour check

**Verify**: `npm run build` → exit 0; `npm test` → `ℹ fail 0`.

Over CDP, on a fresh seed (capture recipe steps 1-2):
1. At launch the selector lists three rows, the first "SIMECQ vs Lobos, Sen.
   M" with "Last project" and the only **visible** "Open"; `move` over row 2
   and its Open appears.
2. "Practice 19 Nov" shows "Video missing" and "Locate video…". Copy
   `/private/tmp/bva-049/media/lobos-v-benfica-2026-11-08.mp4` to
   `/private/tmp/bva-049/media/practice-relinked.mp4`, stub `showOpenDialog`
   (main process, port 9229) to return that path, click "Locate video…": no
   confirm dialog appears, the project opens, a "Video file updated." toast shows.
3. Reopen the selector. Rename "Lobos scouting, 3 games" and save; delete
   **"Practice 19 Nov"** (confirm dialog, then the row is gone). Never delete
   "SIMECQ vs Lobos, Sen. M": the screenshots need it. Close, Open shared
   project (cancel its folder dialog), and the YouTube input + Import button
   + disclaimer are all present and work as before.

Screenshots (`<S>` = 5), both themes: `launch`, `row-hover` (dark: `move` over
row 2), `rename` (dark: pencil on row 2). Compare `launch` dark against
`final-renders/Final-Select-Project.png`.

### Stage 6 · Present mode (`06-rebrand-present`)

#### Step 6.1: `presentProgress.ts`, test first

```ts
export type SegmentState = "played" | "current" | "upcoming";
export function progressSegments(total: number, currentIndex: number, clipFraction: number): Array<{ state: SegmentState; fill: number }>;
// played: fill 1; current: fill = clamp(clipFraction, 0, 1) (NaN → 0); upcoming: fill 0
export const IDLE_MS = 3000;
export function segmentGapPx(total: number): number; // 8 up to 30 clips, 2 above
```

The board draws 8px gaps for ten clips. The 2px value above 30 clips is only
a guard so a 60-clip playlist still leaves each segment a visible width; do
not add more steps.

Tests: 10 clips at index 3 with 0.42; first and last index; NaN fraction;
total 0 returns `[]`; gap at 30 and 31.

**Verify**: `npm test` → `ℹ fail 0`.

#### Step 6.2: Strings

All 11 locales: `app.present.exit` "Exit present mode" / pt "Sair do modo de
apresentação"; `app.present.on` "On" / "Ligado"; `app.present.off` "Off" / "Desligado".

#### Step 6.3: Rebuild the overlay in `PresentMode.tsx`

Keep: the portal, `role="dialog"`, `aria-labelledby`, the clip list, autoplay,
`handleEnded`, keyboard (Esc, Space, ←/→). Drop `inkOn` here (and its
import): the chip text is always ink.
- Layout (PRODUCTION polish, owner call: a larger picture now that the
  controls hide): a centred column with `padding: 24px 3vw 5vh` (the bottom
  5vh keeps the caption inside the title-safe area on a TV); the `<video>`
  in a frame sized
  `width: min(94vw, calc((95vh - 178px) * 16 / 9)); aspect-ratio: 16 / 9; background: var(--bg-black)`.
  178px is the 24px top padding plus the caption block under the picture at
  1440×900 (14 + 8 progress, 26 gap, 30 counter, 16 gap, 60 title, plus line
  boxes, about 154px). At 1440×900 this gives about 1203×677, the Final
  board's 1200×675; taller or wider screens get a bigger picture and the
  caption never drops below 95% of the height.
- Progress: `<div role="progressbar" aria-label={t("app.present.clipCounter", …)} aria-valuemin={1} aria-valuemax={clips.length} aria-valuenow={currentIndex + 1}>`
  with one `<span>` per `progressSegments(...)` entry, 8px high, gap
  `segmentGapPx`. played: `color-mix(in srgb, var(--on-black-text) 60%, transparent)`;
  upcoming: same at 18%; current: `color-mix(in srgb, var(--on-black-accent) 38%, transparent)`
  with an inner fill of `var(--on-black-accent)` at `fill × 100%`. Track the
  fraction from the video's `timeupdate` (`currentTime / duration`).
- Caption band 26px below: line 1 `<p className={styles.counter}>` with
  `t("app.present.clipCounter", …)` (Plex Mono, `clamp(20px, 2.1vw, 30px)`,
  `--on-black-text-2`) and the chips on the same line (filled category
  colour, `color: var(--on-category-ink)` (#1B1813) always, 700,
  `clamp(16px, 1.7vw, 24px)`, padding 6px 14px, no radius). At 24px bold this
  is large text and needs 3:1; every default colour clears it (ratios in
  "Target design › Present"). Below 1440 wide the clamp lowers the size; at its
  16px floor the text is still bold and the darkest defaults (Slate 3.16, Plum
  3.17) stay readable at TV distance, and a coach-picked colour under 3:1 is the
  coach's data, not a reason to switch to white. Line 2 `<h2 id="present-clip-title">` (Plex Sans 600,
  `clamp(32px, 4.2vw, 60px)`, `--on-black-text`, one line, ellipsis).
- Controls at the bottom-right of the caption band: previous / play-pause /
  next, 64px squares, 1px `--on-black-rule` border, transparent, icons
  `--on-black-text`; the pause icon is two bars in `--on-black-accent`
  ("Orange marks playback only"); hover `background: var(--on-black-hover)`
  (added in Stage 1). Keep
  disabled states and labels. Under them the switch:
  `<button role="switch" aria-checked={autoAdvance} onClick=…>` with the
  label text `t("app.present.autoAdvance")` (existing key, "Auto-advance to
  next clip"), a 46×26 track (on: `--on-black-text` fill, 20px black knot
  right; off: 1px `--on-black-text-2` border, hollow, knob left in
  `--on-black-text-2`) and the word `t(autoAdvance ? "app.present.on" : "app.present.off")`.
  Remove `aria-pressed` and the repeat icon.
- Exit: 56px button top-right of the viewport (right 40px, top 32px), an ×
  SVG in `--on-black-text-2`, `aria-label={t("app.present.exit")}`.
- Idle: state `controlsVisible` (initially true). `pointermove` on the root
  and `keydown` on window set it true and restart a `setTimeout(IDLE_MS)` that
  sets it false; clear the timer on unmount. Root gets `data-idle` when hidden.
  CSS: `.controls, .switch, .exitBtn { transition: opacity var(--t-pop) var(--ease) }`
  inside `@media (prefers-reduced-motion: no-preference)`; `[data-idle] .controls, [data-idle] .switch, [data-idle] .exitBtn { opacity: 0 }`
  and `[data-idle] { cursor: none }`. Keyboard focus keeps them visible with
  `:has(:focus-visible)`, not `:focus-within`: `[data-idle] .controls:has(:focus-visible), [data-idle] .switch:focus-visible, [data-idle] .exitBtn:focus-visible { opacity: 1 }`
  (Chromium 120 supports `:has`). `:focus-within` would also match after a
  mouse click on Next, and the controls would then never hide again. Hidden
  controls stay in the tab order (opacity only), so Tab reveals them.
- Delete the old gradient `.overlay`, the round `rgba` button styles and the
  pill chip.

**Verify**: `grep -c 'role="switch"' src/renderer/components/PresentMode.tsx` → `1`;
`grep -c "aria-pressed" src/renderer/components/PresentMode.tsx` → `0`;
`grep -cE "rgba\(" src/renderer/styles/PresentMode.module.css` → `0`;
`grep -c "IDLE_MS" src/renderer/components/PresentMode.tsx` → `1` or more;
`grep -c "inkOn" src/renderer/components/PresentMode.tsx` → `0`;
`grep -c ":has(:focus-visible)" src/renderer/styles/PresentMode.module.css` → `1` or more.

#### Step 6.4: Build, test, screenshots, behaviour check

**Verify**: `npm run build` → exit 0; `npm test` → `ℹ fail 0`.

Over CDP: open Present from the Clip Library with the fixture clips.
1. Right after a `move`, `cdp.mjs 9222 eval "getComputedStyle(document.querySelector('[role=switch]')).opacity"` → `"1"`.
2. Wait 3.5 s without `move`: the same eval → `"0"`; the counter and title still have opacity 1.
3. Wait 3.5 s again, then `cdp.mjs 9222 key Tab Tab 9` (the script sends
   `rawKeyDown` + `keyUp` for non-printable keys), wait 3.5 s more: the
   focused control's container still reads opacity `"1"`. If the Tab does not
   land in the overlay, fall back to
   `cdp.mjs 9222 eval "document.querySelector('[aria-label=\"<Next clip label>\"]').focus()"`
   (`.focus()` from script does not always set `:focus-visible`; if the
   opacity reads `"0"` after the fallback, report it rather than switching
   the CSS to `:focus-within`).
4. Click Next with the mouse (`eval "….click()"`), wait 3.5 s without
   `move`: the controls read opacity `"0"` (a click must not pin them).
5. Emulate reduced motion (`Emulation.setEmulatedMedia` with
   `features: [{ name: "prefers-reduced-motion", value: "reduce" }]`, add it
   to `cdp.mjs` if needed): hiding happens without a transition
   (`getComputedStyle(...).transitionDuration` → `"0s"` or `1e-05s`).

Screenshots (`<S>` = 6): `playing` dark (after a move), `idle` dark and
light (after 3.5 s; light must look the same as dark, Present is black).
Compare `6-idle-dark-after.png` against `final-renders/Final-Present.png`.

### Stage 7 · Rest of the app on the system (`07-rebrand-system`)

The ledger: "The canvas draws three screens; everything else is restyled with
the same system in the build, so the System board must cover the parts they
need." Stage 1 gave everything the tokens; this stage gives the rest of the
app the System board's components, progress device, keycaps and motion
(`../marketing/rebrand-canvas/boards/System.dc.html`, sections 4-6). It
rearranges nothing inside Settings, Stats, Create Clip, Share, feedback or
instructions. Inputs, read before starting:

- Toasts: `Toast.tsx` (icon per type at `:38-47`, no `role`), `Toast.module.css:41-63`
  (`.toast.success|error|warning|info`, each an `rgba()` fill **and** a 4px
  coloured `border-left`), `animation: slideIn` at `:27`.
- Confirm dialog: `src/renderer/contexts/ConfirmContext.tsx:50-105` (already
  `role="alertdialog"`; header icon, close button, message, Cancel then
  Confirm), styles in `ConfirmDialog.module.css`. Focus lands on the close
  button today (first focusable, via `useFocusTrap`).
- Menus: Export (`ClipLibrary.tsx:635-700`, `.exportMenuItem` at `ClipLibrary.module.css:499`),
  sort menu and Filter popover (`ClipFilterBar.tsx`), the speed, volume and
  replay menus (`VideoPlayer.tsx:1218-1356`).
- Clip table: `ClipTable.module.css:20-89` (header, rows, status row tints), bulk bar `:339`.
- Create Clip segments: `ClipCreator.module.css:228-296` (`.quarterBtn`,
  `.quarterBtnActive`, `.playerBtnActive`); after Stage 1 the active ones
  are a paper fill, which the System's segmented control does not allow.
- Progress bars, five copies: `ConvertProgress.tsx:44-52` (styles from
  `ShareProjectModal.module.css:151-165`), `ShareProjectModal.tsx:136-142`,
  `OpenSharedProjectModal.tsx:158-164`, `YouTubeImport.tsx:95-101`,
  `ClipCreator.tsx:709-711`; the export button only swaps its label
  (`ClipLibrary.tsx:622-625`); `index.html` draws a spinner while the bundle loads.
- Shortcuts: `ShortcutsModal.tsx:33-45` builds rows from strings like
  `"Cmd/Ctrl + ← / →"` printed in one `<kbd>` (`:71-72`).
  `KeyBindingEditor.tsx:76-103` prints the raw key in a `common.module.css` `.input` button.
- Clip Library empty state: `ClipLibrary.tsx:760-772` (`noClipsYet` + `startCuttingClips`,
  en "Play the video and press Z at the start of a play, M at the end. Pick a category and the clip saves itself.").
- Donation nudge: an info toast with a "Buy a coffee" action, shown once
  (`ClipLibrary.tsx:107-126`). The System puts it in the hint band:
  "Contextual hints and the donation nudge share one band: 36 px, --text-2,
  dismissible. Keys print as keycaps. One hint at a time."

#### Step 7.1: Shortcut rows, test first

Extend `keycaps.ts` with
`export const SHORTCUT_ROWS: Array<{ keys: Array<{ mods: Modifier[]; key: string }>; labelKey: string }>`
mirroring `ShortcutsModal.tsx:33-45` row for row: Space; mark in / out
(their key comes from `keyBindings` at render, so those rows carry
`key: "markIn"` / `"markOut"` and the component substitutes the bound key);
Esc; `←`,`→` (`seek5s`); alt `←`,`→` (`seek30s`); mod `←`,`→` (`seek1m`);
shift `←`,`→` (`frameStep`); `1–9` (`quickTag`); mod `1` (`toggleSidePanel`);
mod `2` (`toggleBottomPanel`). Tests in `keycaps.test.mts`: 11 rows, the same
`labelKey`s in the same order as today, and `keycapLabel` output for the mod
rows on mac and Windows. (The progress clamp is three lines and lives inline
in `PlayheadProgress`, Step 7.5; no separate module.)

**Verify**: `npm test` → `ℹ fail 0`, at least 3 more passing.

#### Step 7.2: `usePresence` and the Motion table

Create `src/renderer/hooks/usePresence.ts`:
`usePresence(open: boolean, exitMs: number): { mounted: boolean; closing: boolean }`.
When `open` turns false it keeps `mounted` true for `exitMs` with
`closing: true`, then unmounts; when `matchMedia("(prefers-reduced-motion: reduce)").matches`
it unmounts at once. Components render while `mounted` and put
`data-closing` on the element while `closing`.

Then implement the System's Motion table, every rule inside
`@media (prefers-reduced-motion: no-preference)` (the "Reduced motion" column
is what happens otherwise; the global block in `variables.css` already
collapses durations), easing `var(--ease)`:

| Name | Where | What |
|---|---|---|
| Popover, menu | Export menu, sort menu, Filter popover, speed / volume / replay menus, Legend popover | in: opacity 0→1 and `translateY(-4px)`→0 over `var(--t-pop)`; out (`data-closing`): opacity →0 over `var(--t-quick)` via `usePresence(open, 120)` |
| Panel open, close | `.sidePanel` width, `.bottomPanel` height (`App.module.css`) | `transition: width var(--t-panel) var(--ease)` / `height …`; App sets `data-resizing` on `<main>` during a drag and `[data-resizing] .sidePanel, [data-resizing] .bottomPanel { transition: none }` (System: "Panel resize: size follows the pointer directly") |
| Layout preset | Tag / Study / Scout, restore | the same panel transitions, 240ms |
| Toast in / out | `Toast.module.css`, `Toast.tsx` | in: opacity and `translateY(8px)`→0 over `var(--t-panel)` (replaces `slideIn`); out: the local `closing` state of Step 7.3 sets `data-closing`, which fades opacity to 0 and then `max-height` to 0 over `var(--t-pop)` |
| Modal | `.modal` frames (App, ProjectSelector, Shortcuts, Share, Instructions, Feedback, VideoProjectChooser, ShareReview, ConvertProgress, ConfirmDialog) | scrim opacity 0→1 and dialog opacity plus `scale(.98)`→1 over `var(--t-pop)`, on open only |
| Clip created | `Timeline.tsx` | a block whose clip id was not in the previous render's id set (keep a `useRef<Set<number>>`) gets class `.justCreated` for 240ms: a keyframe from `background: var(--color-accent-fill)` to its category colour |
| Present clip change | `PresentMode.tsx` | fade through black: keep `displayIndex` separate from `currentIndex`; on change, fade the frame and caption to opacity 0 over 160ms, then set `displayIndex` (the video `src`, counter, title and chip change at black), fade back in over 160ms. With reduced motion: switch `displayIndex` at once (hard cut) |
| Progress, known / unknown | `PlayheadProgress` (Step 7.5) | known: playhead `transform: translateX` eases over 200ms per update; unknown: the playhead sweeps the bar and back, 1.6 s each way, `infinite`; reduced motion: parked at the centre |

Hover (120ms colour), press (label 1px down) and the 0ms focus ring are
already covered by the button rules from Stages 1-3; check them, do not
re-add. Keep `.markBtn` and the transport free of `transform` on hover.

**Verify**: `grep -rn "prefers-reduced-motion: no-preference" src/renderer/styles | wc -l` → at least 6;
`grep -rn "@keyframes" src/renderer/styles | grep -v "no-preference"` lists only keyframes declared inside such a block (read each file to confirm).

#### Step 7.3: Toasts and the confirm dialog

System "Toast": "Bottom right, 16 px in, newest at the bottom. Success and
warning leave after 4 s; errors stay until dismissed. The icon tells them
apart, not a coloured edge. 400 wide, --raised, 1px --rule. role="status";
errors role="alert"; error icon in --danger."

- Placement, `Toast.module.css:3-14` `.toastContainer`: `bottom: 16px; right: 16px;`
  (from `var(--spacing-lg)`); keep `flex-direction: column` (the newest is
  already last, nearest the corner, per its comment).
- Surface, `.toast` and the four type rules (`:16-63`): one surface for every
  type, `background: var(--bg-tertiary)`, `border: 1px solid var(--border-color-hover)`,
  `color: var(--text-primary)`, `width: 400px`; delete every `border-left`
  and `rgba()` fill. Icons keep their type: error icon
  `color: var(--color-danger-ink)`, the others `var(--text-secondary)`.
- Roles, `Toast.tsx`: `role="alert"` on error toasts, `role="status"` on the
  others. The close button gets `aria-label={t("app.buttons.close")}` if it
  lacks one.
- Timing, `Toast.tsx:29-36` (today `duration = 5000` for every type, then
  `setTimeout(onClose, duration)`): an explicit `duration` from the caller
  still wins (e.g. `showInfo(…, 8000)` in ProjectSelector); without one,
  success, warning and info use 4000 ms and **error sets no timer** (it stays
  until the coach closes it). Remove the `= 5000` default.
- Exit, `Toast.tsx`: a local `const [closing, setClosing] = useState(false)`.
  Both the timer and the close button call `beginClose()`, which sets
  `closing` and, after 200 ms (0 when
  `matchMedia("(prefers-reduced-motion: reduce)").matches`), calls the
  existing `onClose` (which removes the toast through `useToast.removeToast`,
  `useToast.ts:32-34`; `useToast.ts` and `ToastContext.tsx` do not change).
  The toast element gets `data-closing={closing || undefined}`; the CSS of the
  Motion table animates it.
- Confirm dialog, `ConfirmContext.tsx` + `ConfirmDialog.module.css` (System
  "Confirm dialog": "The only place the danger fill appears. Focus opens on
  Cancel. The destructive button names the action. role="alertdialog", 420
  wide. Esc and Cancel close it."): dialog width 420px; add `data-autofocus`
  to the Cancel button (`useFocusTrap.ts:18-26` focuses a `[data-autofocus]`
  element before the first focusable one); Cancel stays left of the confirm
  button; a danger confirm uses the `--color-danger` fill with white, a
  non-danger confirm is the primary (`--color-primary` / `--on-primary`).
  Keep the header icon (`--color-danger-ink` for danger, `--text-secondary`
  otherwise) and the close button. `VideoProjectChooser.tsx` imports the same
  `ConfirmDialog.module.css` (`:8`): open it after the change (open a video
  that already has a project, so the chooser appears) and check its layout
  still holds; fix only what the shared rules broke.

**Verify**: `grep -c "border-left" src/renderer/styles/Toast.module.css` → `0`;
`grep -cE "rgba\(" src/renderer/styles/Toast.module.css` → `0`;
`grep -c "role=" src/renderer/components/Toast.tsx` → `1` or more;
`grep -c "= 5000" src/renderer/components/Toast.tsx` → `0`;
`grep -c "data-autofocus" src/renderer/contexts/ConfirmContext.tsx` → `1`.

#### Step 7.4: Modal frame, menus, table, segments

- Modal frame (System "Modal frame": "Title band, body, footer band … --raised,
  1px --rule, no radius, no shadow, over --scrim; focus trapped; title Space
  Grotesk 700 20; footer: secondary left of primary"): in each modal CSS
  module listed in Scope, the dialog surface `var(--bg-tertiary)` with
  `1px solid var(--border-color-hover)`; the title `font-family: var(--font-display); font-size: 20px; font-weight: 700`;
  the footer band with a top hairline and the secondary button rendered
  **before** the primary in the markup where it is not already (check
  `FeedbackModal.tsx`, `ShareProjectModal.tsx`, `VideoProjectChooser.tsx`,
  `ClipCreator.tsx`; change only the order of the two buttons).
- Menus (System "Menu": "rows 34 px with a 16 px icon … hover --raised-2;
  focus 2px --text ring, inset 2"): `.exportMenuItem` and the other menu rows
  `min-height: 34px`, icon box 16px, hover `--bg-quaternary`,
  `:focus-visible { outline: 2px solid var(--text-primary); outline-offset: -2px }`;
  popover surfaces `var(--bg-tertiary)`, 1px `--border-color-hover`, no shadow.
- Export menu keyboard (System "Menu": "↑↓ moves, Enter picks, Esc closes and
  returns focus to Export Clips"): in `ClipLibrary.tsx` give the menu items
  `role="menuitem"` (the container already has `role="menu"`, `:635`), focus
  the first item when the menu opens, and add an `onKeyDown` on the menu
  copied from `ClipFilterBar.tsx:133-146` `onSortMenuKeyDown` (ArrowDown,
  ArrowUp, Home, End move focus over `[role="menuitem"]`; Enter and Space are
  native button clicks). Escape closes the menu and focuses the Export Clips
  button (keep a ref on it); `useDismissableMenu` already closes on Escape, so
  add the focus return in the menu's own Escape branch.
- Clip table (System "Clip table and bulk bar": "row 32, header 28 in Plex
  Mono 11; hover --raised, checked --raised-2; light checked: 2px ink left
  rule; bulk bar: --raised band, 40"): `thead th` height 28px, `font-family: var(--font-mono)`,
  11px, text-2; `tbody tr` height 32px; hover `--bg-tertiary`; checked
  `--bg-quaternary` plus `box-shadow: inset 2px 0 0 var(--text-primary)`;
  remove the status row tints (`.rowKeep`, `.rowCut`, `.rowReview`,
  `:68-80`; status now shows in its own control) and their `rowClass` helper
  if nothing else reads it; `.bulkBar` 40px, `var(--bg-tertiary)`, bottom hairline, no accent border.
- Segmented controls (System "Segmented control": "selected: --raised-2,
  --text, 500; hover: --raised; Quarter in Plex Mono, words in Plex Sans 12"):
  `ClipCreator.module.css` `.quarterBtnActive` and its hover:
  `background: var(--bg-quaternary); color: var(--text-primary); font-weight: 500;`
  (not the paper fill Stage 1 left), quarter labels in `var(--font-mono)`;
  `.playerBtnActive` the same. The other selected-segment rules that are
  still a `--color-primary` fill after Stage 1 get the same raised-2 style,
  and only these: `Telestration.module.css:107 .toolBtnActive` (and its
  `:hover` at `:113`), `Telestration.module.css:155 .widthBtnActive` (its
  `.widthDot` at `:175` becomes `var(--text-primary)`),
  `VideoPlayer.module.css:513 .activeSpeed` (and `:518` hover),
  `AnnotationTimingControl.module.css:57 .toggleOn:hover`. Already handled
  elsewhere, leave them: `App.module.css .presetBtnActive` (Stage 3),
  `ClipLibrary.module.css .viewToggleActive` (Stage 3),
  `VideoPlayer.module.css .drawButtonActive` (Stage 3),
  `PresentMode.module.css .toggleActive` (Stage 6), `StatsDashboard.module.css .tabActive`
  and `ClipFilterBar.module.css .barButtonActive` (already `--color-accent-ink`,
  which Stage 1 made `--text-primary`), `Telestration.module.css .colorBtnActive`
  (a drawing colour, data).

**Verify**: `grep -n "quarterBtnActive" -A3 src/renderer/styles/ClipCreator.module.css | grep -c "color-primary"` → `0`;
`grep -c "rowCut" src/renderer/styles/ClipTable.module.css` → `0`.

#### Step 7.5: The playhead-on-track progress device

Create `src/renderer/components/PlayheadProgress.tsx` and its CSS module
(System "Playhead on track": "A 4 px bar with a 12 px round playhead in the
accent. The playhead's position is the progress; no second fill. Bar: ink on
paper, --rule on the dark app. Text says what is happening."):

```tsx
interface PlayheadProgressProps {
  value: number | null;   // 0-1; null (or NaN) = indeterminate
  label: string;          // aria-label
  valueText?: string;     // aria-valuetext, e.g. ConvertProgress's "32:33 of video done" while the percent is unknown
}
```
Inline the clamp in the component (no utility module):
`const known = value != null && Number.isFinite(value); const pos = known ? Math.min(1, Math.max(0, value)) : null;`
Callers that hold a 0-100 percent pass `percent / 100`.
Renders `role="progressbar"`, `aria-label={label}`, `aria-valuemin={0}`,
`aria-valuemax={100}`, `aria-valuenow={Math.round(pos * 100)}` only when
known, `aria-valuetext={valueText}` when given; a 4px bar
(`--track` in dark; in light `--text-primary`, so give the bar
`background: var(--progress-bar)` and add `--progress-bar: var(--track)` /
light `var(--text-primary)` to `variables.css`) and a 12px round playhead in
`var(--color-accent)` at `left: calc(pos * 100%)` (translated -50%); indeterminate
adds a class with the sweep keyframe (Motion table). The accent here is
allowed: the System draws the progress playhead in the accent ("ink bar, rust playhead").

Replace the five bars with it, keeping each one's text label and its
percent computation (passed as `percent / 100`). ConvertProgress passes
`value={known ? (progress.percent ?? 0) / 100 : null}` and
`valueText={known ? undefined : clock(progress.seconds)}`, the same text its
bar carries today (`ConvertProgress.tsx:43-53`). The others: ShareProjectModal,
OpenSharedProjectModal, YouTubeImport, ClipCreator. In ClipLibrary, while
`isExporting`, render an indeterminate `PlayheadProgress` under the header
with `label={t("app.clips.exportingClips")}`. In `index.html`, replace the
spinner with a static-CSS version of the same device (a 4px bar and a 12px
circle sweeping with `@keyframes`, inside the media query). `variables.css`
is not loaded at first paint, so use the tokens with the **dark** values as
fallbacks: `var(--track, #4A443A)` for the bar, `var(--color-accent, #FF964F)`
for the playhead, `var(--bg-primary, #1B1813)` for the page.
Delete the now-unused `.progressBar` / `.progressTrack` / `.progressFill`
rules in each module (grep each class in its component first).

**Verify**: `grep -rln "PlayheadProgress" src/renderer/components` lists the
six components above plus `PlayheadProgress.tsx`;
`grep -rn "progressFill" src/renderer/components` → no output.

#### Step 7.6: Keycaps in Shortcuts and Key Bindings, tabular figures

- `ShortcutsModal.tsx`: build the rows from `SHORTCUT_ROWS`; each key is a
  `<Keycap>` (`keycapLabel` per platform, mark keys from `keyBindings`), two
  keys separated by a space; descriptions unchanged. Delete the old string
  array.
- `KeyBindingEditor.tsx`: inside each hairline button render
  `<Keycap>{keyBindings.markInKey.toUpperCase()}</Keycap>` (and markOut);
  while editing, keep the "Press any key..." text. System: "Settings, Key
  Bindings: a keycap inside a hairline button."
- Tabular figures: in every CSS rule that sets `font-family: var(--font-mono)`
  add `font-variant-numeric: tabular-nums;` (`grep -rn "var(--font-mono)" src/renderer/styles`
  lists them).

**Verify**: `grep -c "Cmd/Ctrl" src/renderer/components/ShortcutsModal.tsx` → `0`;
`grep -c "<Keycap" src/renderer/components/KeyBindingEditor.tsx` → `2`;
`grep -rn "var(--font-mono)" src/renderer/styles | wc -l` equals
`grep -rn "tabular-nums" src/renderer/styles | wc -l` (or the second is larger).

#### Step 7.7: Clip Library empty state and the donation nudge

- Empty state (System "Empty state": "Inside a panel, drop the mark and keep
  the line, with its keycaps"): drop the film icon; heading `noClipsYet`;
  the line through `<Trans i18nKey="app.clips.startCuttingClips" values={{ markIn, markOut }} components={{ key: <Keycap /> }} />`
  with the keys from `window.electronAPI.getKeyBindings()` (as
  `ShortcutsModal.tsx:23` loads them; default `Z` / `M` until it resolves),
  upper-cased. Change the
  `startCuttingClips` value in all 11 locales: en
  `Play the video and press <key>{{markIn}}</key> at the start of a play, <key>{{markOut}}</key> at the end. Pick a category and the clip saves itself.`,
  pt `Reproduz o vídeo e prime <key>{{markIn}}</key> no início de uma jogada e <key>{{markOut}}</key> no fim. Escolhe uma categoria e o clipe fica guardado.`
  (the file's current wording with only Z and M replaced; keep two full stops).
  The other nine: take each file's current value and replace only its Z and M
  with `<key>{{markIn}}</key>` and `<key>{{markOut}}</key>`.
- Donation nudge: give `ContextualHint` an optional
  `action?: { label: string; onClick: () => void }` rendered as a text button
  before the dismiss button. In ClipLibrary declare
  `const [showDonationNudge, setShowDonationNudge] = useState(false);` next to
  the other state (`ClipLibrary.tsx:127-130`). In `recordExportedClips`
  (`:109-126`) keep the condition exactly
  (`total >= DONATION_NUDGE_THRESHOLD && !loadPref(STORAGE_KEYS.DONATION_NUDGE_SHOWN, false)`)
  and its `savePref(STORAGE_KEYS.DONATION_NUDGE_SHOWN, true)`, and replace
  only the `showInfo(…)` call with `setShowDonationNudge(true)`. Render
  `<ContextualHint hintId="donation-nudge" message={t("app.donation.nudge", { count: DONATION_NUDGE_THRESHOLD })} action={{ label: t("app.donation.nudgeAction"), onClick: () => window.electronAPI.openExternal(DONATION_URL) }} />`
  in the hint position when `showDonationNudge` is true. One hint at a time:
  when the nudge shows, the `first-clip` / `first-export` hints do not render.

**Verify**: `grep -c "<key>" src/i18n/locales/*.json` → `3` for each file (two from Stage 3, one line here);
`grep -c "showInfo" src/renderer/components/ClipLibrary.tsx` → `0` if nothing else used it (then also drop it from the destructuring);
`npm run lint:locales` → exit 0.

#### Step 7.8: Build, test, screenshots, behaviour check

**Verify**: `npm run build` → exit 0; `npm test` → `ℹ fail 0`.

Over CDP on a fresh seed:
1. Delete clip 4 from its card: the confirm dialog is 420px wide
   (`eval "document.querySelector('[role=alertdialog] > div').getBoundingClientRect().width"` → `420`)
   and `eval "document.activeElement.textContent"` → the Cancel label. Cancel.
2. Trigger a toast (rename a clip title in place): it has `role="status"`,
   no coloured left edge, sits 16px from the bottom and right edges
   (`getBoundingClientRect()` of the container: `innerWidth - right` → `16`,
   `innerHeight - bottom` → `16`), and is gone 4.5 s later. Errors have no
   timer by construction (Step 7.3 grep); no error is triggered here.
3. Open Present, press → : the frame fades out and in (with reduced motion
   emulated, the counter changes at once).
4. Emulate reduced motion and open the Export menu: it appears with no
   transition (`transitionDuration` / `animationDuration` read `0s` or near it).
5. Open the Export menu (`eval` click on Export Clips): focus is on "Video
   Files"; `key ArrowDown ArrowDown 40` moves focus to "Zip to Share";
   `key Escape Escape 27` closes the menu and
   `eval "document.activeElement.textContent"` contains the Export Clips label.

Screenshots (`<S>` = 7), both themes: `confirm` (delete dialog), `toast`
(the success toast after editing a clip title in place),
`export-menu`, `create-clip` (seek 2162, Z, seek 2180, M), `shortcuts`
(the `?` button), `settings-keys` (Settings, Key Bindings), `library-empty`
(a second seeded project without clips: open "Lobos scouting, 3 games").

## Test plan

**Automated** (`npm test`), new files and cases:

| Stage | File | Covers |
|---|---|---|
| 1 | `src/shared/scoutingReport.test.mts` (edit) | the fallback colour is the uncategorised grey |
| 2 | `src/renderer/utils/clipFilters.test.mts` (add) | `categoryPath`: parent, child, unknown |
| 3 | `src/renderer/utils/keycaps.test.mts` | mac and non-mac labels for every transport key; `isMacPlatform` |
| 3 | `src/renderer/utils/marking.test.mts` | phases, live duration, region while marking and marked |
| 3 | `src/renderer/utils/timelineLanes.test.mts` | lane order, empty lanes, roll-up counts, no double count |
| 4 | `src/renderer/utils/timelineZoom.test.mts` | marking zoom, scroll, follow, transitions, steps, ruler ticks |
| 6 | `src/renderer/utils/presentProgress.test.mts` | segments, clamping, gaps |
| 7 | `src/renderer/utils/keycaps.test.mts` (add) | `SHORTCUT_ROWS` order and labels on mac and Windows |

Model every new test file on `src/renderer/utils/projectPlayback.test.mts`.

**Manual** (each stage's screenshot and behaviour checks above), plus on every
stage: Tab through the changed screen in both themes and see a focus ring on
every control; Electron draws no `:focus-visible` ring when the window lacks
OS focus, so click the window first.

## Done criteria

Every stage, before its PR (all must hold):

- [ ] `npm test` exits 0 with `ℹ fail 0`
- [ ] `npm run build` exits 0 (includes `lint:locales` and `tsc`)
- [ ] `git status` shows changes only to that stage's in-scope files
- [ ] `ls /Users/kauredo/code/personal/basketball-video-analyzer/shots-049/<S>/` lists a `-before.png` and an `-after.png` for each listed screen and theme
- [ ] The stage's no-feature-loss items (below) are ticked in the PR description

Stage 1:
- [ ] `grep -rniE "0b7972|075450|3ed0c2|151319|1c1a21|232028|2a2733|ede9f2|a79fb4|9a93ab|756d83|7a7386|2c2834|443e51|56506a" src/renderer src/shared` prints nothing
- [ ] `grep -rln "var(--color-accent)" src/renderer/styles` prints only `ClipCreator.module.css`, `VideoPlayer.module.css` and `variables.css`
- [ ] `grep -c "latin-" src/renderer/index.tsx` prints `0`
- [ ] `magick identify assets/icon.ico | wc -l` prints `7`; the packaged `electron.icns` is byte-identical to `assets/icon.icns`
- [ ] the icns 1024 slot trims to about `824x824` with a transparent margin (Step 1.5)
- [ ] `grep -c "M14,13h72" src/renderer/components/Mark.tsx` prints `1`

Stage 2:
- [ ] `grep -c '"statusCut": "Discard"' src/i18n/locales/en.json` prints `1`; `grep -c '"statusCut": "Descartar"' src/i18n/locales/pt.json` prints `1`
- [ ] `grep -n 'CLIP_STATUSES' src/renderer/utils/constants.ts` shows `["keep", "review", "cut"]`
- [ ] `grep -c "#9947A0" src/main/database.ts` prints `2`
- [ ] `grep -rn "chipSub" src/renderer` prints nothing
- [ ] `grep -rln "inkOn" src/renderer/components` prints only `PresentMode.tsx`
- [ ] the fixture DB check in Step 2.3 shows the new preset colours and untouched project colours

Stage 3:
- [ ] `grep -c "ContextualHint" src/renderer/components/VideoPlayer.tsx` prints `0`
- [ ] `grep -c "<key>" src/i18n/locales/*.json` prints `2` for each of the 11 files
- [ ] `grep -c "organizeCategories\|timelineInfo\|timelineFooter\|PresetDiagram" src/renderer/components/Timeline.tsx src/renderer/App.tsx` prints `0` for both
- [ ] `grep -c "markInTime" src/renderer/components/Timeline.tsx` prints at least `2`
- [ ] `grep -c '"inTick"' src/i18n/locales/*.json` prints `1` for each file
- [ ] `grep -c "SIDE_MIN\|BOTTOM_MIN" src/renderer/App.tsx` prints at least `2`
- [ ] the three new test files exist and pass

Stage 4:
- [ ] `src/renderer/utils/timelineZoom.test.mts` exists and passes
- [ ] `grep -c 'type="range"' src/renderer/components/Timeline.tsx` prints `0`
- [ ] behaviour checks 1-5 in Step 4.3 pass (recorded in the PR)

Stage 5:
- [ ] `grep -c "selectProjectTitle\|lastProjectTag\|locateVideoAction" src/renderer/components/ProjectSelector.tsx` prints at least `3`
- [ ] `grep -rn "lastProjectOpened" src/renderer src/i18n` prints nothing
- [ ] behaviour checks 1-3 in Step 5.5 pass
- [ ] `grep -c "projectCount_" src/i18n/locales/*.json` prints `0` for each file
- [ ] the Create new project row is outlined (`5-launch-dark-after.png`), and Locate video… opens with no confirm (check 2)

Stage 6:
- [ ] `grep -c 'role="switch"' src/renderer/components/PresentMode.tsx` prints `1`
- [ ] `grep -cE "rgba\(" src/renderer/styles/PresentMode.module.css` prints `0`
- [ ] `grep -c "inkOn" src/renderer/components/PresentMode.tsx` prints `0`
- [ ] `grep -c "95vh - 178px" src/renderer/styles/PresentMode.module.css` prints `1`
- [ ] behaviour checks 1-5 in Step 6.4 pass

Stage 7:
- [ ] `grep -c "border-left" src/renderer/styles/Toast.module.css` prints `0`
- [ ] `grep -c "data-autofocus" src/renderer/contexts/ConfirmContext.tsx` prints `1`
- [ ] `grep -c "= 5000" src/renderer/components/Toast.tsx` prints `0`
- [ ] `grep -c 'role="menuitem"' src/renderer/components/ClipLibrary.tsx` prints at least `5`
- [ ] `grep -rn "progressFill" src/renderer/components` prints nothing
- [ ] `grep -c "Cmd/Ctrl" src/renderer/components/ShortcutsModal.tsx` prints `0`
- [ ] `grep -c "<key>" src/i18n/locales/*.json` prints `3` for each of the 11 files
- [ ] `src/renderer/hooks/usePresence.ts` exists; behaviour checks 1-5 in Step 7.8 pass
- [ ] The Status cell of the existing 049 row in `plans/README.md` says DONE with the seven PR links (do not add a row)

## No-feature-loss review (every stage, in the PR description)

The ledger's rule: "No feature of the app is lost, of any age." Check each
item that the stage's screens touch, and say "untouched" for the rest. A
missing item is a STOP, not a judgment call.

1. Layout presets Tag / Study / Scout with the "(edited)" dot and click-to-restore; side and bottom panel toggles (Cmd/Ctrl+1/2) and drag-to-resize on both panels.
2. "Game recording" select + "Add game".
3. Video error state: "Make a playable copy" / "Locate video" and its progress.
4. Scrub bar with Mark In / Out markers and saved-drawing pins (timing editor, remove).
5. Transport: play, 1m / 30s / 5s back and forward, frame step, time readout, jump to time, volume, speed 0.5x-2x, drawings replay length Off-10s, draw toggle.
6. Contextual hints (first clip, first export), the donation nudge (a toast until Stage 7, then the hint band, still once, still with "Buy a coffee") and the mark hints (in the mark band from Stage 3).
7. Mark In / Mark Out / Clear Marks; quick tag 1-9.
8. Drawing toolbar (freehand, arrow, line, rectangle, circle, text, three widths, undo, clear all, save annotated image, save drawing to this moment, clear & play, done, move, minimize) and drawing replay.
9. Bottom clip list: its own search, category select, Narrow / Wide / Full, columns incl. Notes and Status.
10. Visual timeline: zoom, ruler, one lane per category incl. parents, marker shapes, legend.
11. Clip Library: Cards / Table, Present, Open Clips Folder, Share project, Export menu of five (Video Files, Zip to Share, CSV / JSON, Save project, Sportscode XML), Filter popover (category / player / status), sort by date / duration / title both ways, removable chips, summary "10 of 10 · 4:52".
12. Cards: inline title and notes edit, category tags, jump to source, play, delete; table bulk bar (add category, set status, delete, clear).
13. Empty states, export-by-category section.
14. Select Project: create, open shared (with review of a returning project's changes), YouTube / Vimeo import + disclaimer, recent projects with rename, delete, video missing (+ Locate video…), last opened; close.
15. Video Project Chooser; Create Clip (title, notes, quarter Q1-OT, categories with select all / clear, players, court location).
16. Settings (11 languages, dark / light, quick start guide, key bindings, category manager with subcategories and swatches, category presets save / load, players, about, reset database); Keyboard Shortcuts; Stats (overview, court map click-to-clip, filters, save as image, scouting report PDF, game picker); Send Feedback; Instructions; Share project; toasts; confirm dialogs.
17. Present mode: previous / next, play / pause, auto-advance, counter, exit, keyboard (Esc, Space, ←/→).
18. Progress for export, playable copy, share, open shared, YouTube download and clip cutting (Stage 7 swaps the bar; every one must still report).
19. Resume playback on reopen.

## STOP conditions

Stop and report back, do not improvise, if:

- The drift check shows changes to in-scope files that make a "Current state" excerpt untrue.
- `gh stack` is missing or refuses to create the stack.
- Any no-feature-loss item disappears or stops working after a stage, and
  keeping it needs a design choice the boards do not make.
- The header wraps or spills at 1280 px wide in any locale after Stage 1 or
  Stage 3. First shrink the project title's `max-width`; if it still wraps,
  report the locale and the measured width.
- A token re-point leaves text or an icon on a fill with contrast below 4.5:1
  (3:1 for 18px+ or icons) in either theme and the System table offers no
  token that fixes it.
- `handleSelectProject` or `locateRecording` no longer match the Stage 5
  excerpts (the Locate video… path depends on them).
- `<Trans>` with `components={{ key: <Keycap /> }}` renders the raw `<key>`
  tag or loses the interpolated key in any locale.
- The marked region at Stage 4 cannot reach 70px at `MAX_ZOOM` on a 1280 px
  window with the fixture video (would need a larger ceiling or a different rule).
- The seeded fixture is refused by the app (Step 0.5).
- A Stage 7 motion needs a component restructure beyond keeping an element
  mounted for its exit (`usePresence`); report which one rather than rewriting it.
- A step's verification fails twice after a reasonable fix attempt.

## Do not decide (owner calls still open in PRODUCTION.md)

Build the approved palette as written and leave these alone. Mention them in
the Stage 2 PR description as open:

1. "Default preset has both Offense › Fast Break and top-level Transition (critics: one play, two homes)." Do not remove, rename or merge either category.
2. Settled by the owner on 2026-11-29: Transition is royal blue `#1E5CF5`, not green, so it stays apart from the Rebounding greens for colour-blind viewers. Do not change `#73972B` or `#489A7B`.

Already decided by the owner after review, so do not reopen: the macOS icon
is padded to Apple's grid; the Select Project scrim follows the Final board;
the Whole game strip is built read-only; every feature stays.

## Maintenance notes

- `--color-primary` now means the **neutral** primary fill (paper on dark, ink
  on light) and `--color-accent` the cut. A future control that is not part
  of cutting a clip must never use `--color-accent`. Reviewers: run
  `grep -rln "var(--color-accent)" src/renderer/styles` on every UI PR; the
  allowed files after this plan are `VideoPlayer`, `ClipCreator`, `Timeline` and `variables.css`.
- `--color-accent-ink` survives as an alias of `--text-primary` so the 28 old
  call sites resolve; a cleanup can rename them later.
- `timelineZoom.ts` takes the label column width from a runtime measurement
  of the ruler's sticky cell, not a constant; if `--lane-label` changes,
  nothing else needs to.
- The Whole game strip is display-only. Clicking it to scroll is a cheap
  follow-up.
- The keycap glyphs come from the system face on purpose (PRODUCTION Finish).
- `CLIP_STATUSES` order changed to Keep / Review / Discard; the stored value
  `"cut"` did not. Session files and shares are unaffected.
- The repalette in `database.ts` now lists two generations of old colours; a
  future palette change appends a third, never replaces them.
- Nothing from PRODUCTION is deferred inside the app: the three app polish
  items ship in Stages 3, 5 and 6, and the System board's toast timing,
  Present fade and Shortcuts keycaps ship in Stage 7. The website half of
  PRODUCTION (copy, iPhone download check, hero crop, design-system.md
  keep-list) is plan 050. Errors now stay until dismissed: if coaches find
  stuck error toasts annoying, the fix is a cap on how many stay, not a timer.
- Exit animations: popovers and menus use `usePresence`; toasts use their
  own `closing` state in `Toast.tsx` because `useToast` removes them by id.
  A new popover should use `usePresence` rather than its own timer.
- Docs that describe the app live in three places (README, `website/public/llms.txt`,
  site copy). None of them names the teal or "Cut" today; re-check after Stage 2.

## Plan review

Blind review applied 2026-11-28: `.annotationTiming` added to the label
re-points; ContextualHint callers corrected (the donation nudge was a toast);
`clipsSummary` is a single key; Stage 7 added for the rest of the app
(toasts, confirm, modal frame, menus, table, segments, progress device,
empty state, nudge, tabular figures, keycaps, Motion table); Present chip
always ink, Final-Present sizes win; deletion guards moved to the steps that
remove the last caller (`projectCount` grep uses the full key path); no
invented card selection, Play gets an `aria-label`; idle controls use
`:has(:focus-visible)`; `keyBindings.*Key.toUpperCase()` in `<Trans>`; Stage 4
geometry with a measured label column and re-zoom after Z following M;
deterministic SQLite fixture seeded per run under `/private/tmp`; Step 5.5
deletes "Practice 19 Nov"; macOS icon padded; nits (seek5s reused, `.srOnly`
copied, 176px lanes and aligned ruler, dead CSS removed, one Chevron,
`skipButton*` removal, icon-free Stats/Settings, Legend focus, separator
values, filled hidden Open, switch label key, CDP `rawKeyDown`).

Second blind review applied 2026-11-29 (owner let the orchestrator decide):
category colour as data in Create Clip, Court map detail and Share review
(Stage 2); System toast timing, placement and exit, Export menu keyboard
(Stage 7); the PRODUCTION polish items built (In tick, outlined Create new
project, larger Present picture); screenshots to `shots-049/`, published by
the orchestrator; Cancel focus via `data-autofocus`; Stage 7 scope widened;
ink video well on every container in light; reuse of `layoutPresets`
limits, `findCategory`, `categoryFamily`, ClipTable's `.srOnly`; progress
clamp inlined with `valueText`; Keycap, tag spacing, scroll timing, overlay
stacking, lane filtering, Legend focus, locate mode, first-paint colours,
explicit segment list, nudge state, `--header-height`, Greek 600 all decided;
worktree `app-rebrand` with `01-`…`07-` branches; native status select
recorded as a deviation.
