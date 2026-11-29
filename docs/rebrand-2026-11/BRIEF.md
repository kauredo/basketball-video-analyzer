# Brief: Basketball Video Analyzer rebrand

You are one of several designers working blind, in parallel. You design ONE direction. Do not look at other designers' files in the canvas folder.

## The product

Basketball Video Analyzer (BVA) is a free, open-source (AGPL-3.0) desktop app for Windows, macOS (Apple Silicon) and Linux. Coaches at club and school level, working alone on their own laptop, usually the evening after a game, load game video, mark clips with keyboard shortcuts (Z = start, M = end), tag clips with categories, players and quarter, then export folders of MP4s per category or play them back full screen to the team (Present mode). Everything stays on the coach's computer. No account, no paid tier. Built by one coach-developer, first-person voice ("I got tired of scrubbing through game tapes in VLC, so I built this.").

Personality: "Plain. Specific. Unimpressed." Nothing in the design is louder than that voice.

## The new identity (FROZEN: every direction uses exactly this)

The mark: a backboard that is also a video screen. A horizontal track runs across the screen with a round playhead on it; below the board hangs a net. The wordmark is "Basketball" in Space Grotesk Bold where the final "ll" are two upright pause bars in the accent colour, with "Video Analyzer" in Space Grotesk Medium underneath.

Mark as inline SVG (viewBox 0 0 100 100, `fill="currentColor"`, evenodd):
```
<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M14,13h72c5.33333,0 8,2.66667 8,8v37c0,4.66667 -2.33333,7 -7,7l-12.90011,0c-4.18828,7.02241 -8.28879,13.5112 -9.09989,20c-9.33333,4 -19.33333,4 -30,0c-1.58408,-7.12837 -5.05015,-13.62942 -8.9076,-20h-13.0924c-4.66667,0 -7,-2.33333 -7,-7v-37c0,-5.33333 2.66667,-8 8,-8zM87,20h-74v25.5l45.45963,0c1.00642,-2.63137 3.55518,-4.5 6.54037,-4.5c3.86599,0 7,3.13401 7,7c0,3.86599 -3.13401,7 -7,7c-2.9852,0 -5.53395,-1.86863 -6.54037,-4.5l-45.45963,0v8.5h74zM39,73l4.44444,-8h-10.66667zM61,73l6.22222,-8h-10.66667zM50,85l9,-7l-9,-10l-9,10z"/></svg>
```
For the app icon variant (playhead in accent) add `<circle cx="65" cy="48" r="7" fill="#FF964F"/>` over the path.

Full lockups, already uploaded (use with `<img>`, height sets size, aspect 640:158):
- Lockup for paper backgrounds (ink letters, rust bars): brand package `lockups/horizontal-light.svg`
- Lockup for ink backgrounds (paper letters, orange bars): brand package `lockups/horizontal-dark.svg`
Below ~140px wide use the mark alone plus text, or the mark alone.

Colour:
- Paper `#F6F2EA`, Ink `#1B1813`.
- Rust `#AD430D` is the accent ON PAPER (white on rust 5.86:1; rust on paper 5.25:1).
- Orange `#FF964F` is the accent ON INK (orange on ink 8.2:1; ink text on orange fill 8.2:1; never white on orange).
- Rule from the brand guide: "Paper and ink carry the name. Orange marks pause or playback." The accent is scarce: one accent, one job.
- Warm neutral scale (website, already shipped): 50 `#F6F2EA` page, 100 `#EDE7DB` alternate band, 200 `#E5DFD1` fills, 300 `#DED5C4` hairline, 400 `#BFB39C` second rule / frames, 500 `#A39880` non-text, 600 `#8B8272` micro-labels only (3.4:1 on paper), 700 `#5C5648` body (6.53:1), 800 `#3B372E`, 900 `#1B1813` headline ink.

App tokens (the teal and the plum graphite are RETIRED):
- Dark (default theme): deepest/video surround `#12100D`, ground `#1B1813`, raised `#23201A`, raised-2 `#2C2821`, hairline `#37322A`, strong rule `#4A443A`, text `#F6F2EA`, text-2 `#BFB39C` (8.55:1), muted `#A39880` (6.2:1), accent `#FF964F` with ink text on it, accent hover `#FFAD73`.
- Light: ground `#F6F2EA`, raised `#EDE7DB`, raised-2 `#E5DFD1`, hairline `#DED5C4`, strong rule `#BFB39C`, text `#1B1813`, text-2 `#5C5648`, muted `#8B8272` (micro-labels only), accent `#AD430D` with white text, accent hover `#8E360A`.
- Danger only for what destroys: dark text `#EF9A9A`, light text `#B3261E`, fill `#D32F2F`. "Clear Marks" stays muted, never red.

Type (Google Fonts `css2` link in `<helmet>` is allowed):
- Website: Space Grotesk (display, 500/700) + DM Sans (body, 400/500/700). Mono for timecodes: IBM Plex Mono.
- App: IBM Plex Sans (UI body; it has Greek, and the app ships in 11 languages incl. Greek), IBM Plex Mono for EVERY number, keycap, timecode and micro-label, Space Grotesk only for the project title and panel headings.

Shape language (from the shipped "Scorebook" system, still binding): 1px hairlines on full-bleed ruled bands; no cards, no drop shadows, no radii above 1px (the app icon's own rounded square is the only exception), no fills that are not functional; each band does one job. Focus: 2px solid outline, 2px offset.

Category colours are DATA, never decoration; the UI may not borrow them. Default category preset (indented = child, shown with the `└` branch glyph):
Offense `#B15F43`; └ Pick & Roll `#A94EBC`; └ Isolation `#3B7B9B`; └ Fast Break `#5D7E30`; └ Post Up `#BC4E85`; Defense `#4075BF`; └ Man-to-Man `#1C9C71`; └ Zone Defense `#826BC7`; └ Press `#947538`; Transition `#3B9B3B`; Rebounding `#A144E4`; └ Offensive Rebound `#0B7972` (new: its old #D06125 sat too close to the brand orange); └ Defensive Rebound `#D4355D`; Turnovers `#D926BB`; Special Plays `#8F8F14`. Uncategorised `#7F7F7F`.

Keep-list (binding, must appear where the screen has them): Z/M printed on the mark controls ("Mark In (Z)", "Mark Out (M)"); the `└` glyph on subcategory chips; per-category swimlanes on the timeline; the Q1 Q2 Q3 Q4 OT quarter row; the first-person voice on the site; the YouTube disclaimer "This relies on YouTube and Vimeo and may not always work."; Space Grotesk on warm paper for the site; the Select Project screen.

Anti-references: sports-brand loud (not Nike, not ESPN); the generated-landing-page look (accent glow under the CTA, giant ghost numerals behind step headings, a 2x2 of identical cards, an eyebrow restating the heading, gradient washes, left-border cards, emoji); Material defaults; analytics-dashboard chrome (hero metric rows, KPI tiles); court line-work decoration on the site.

Copy rules: plain sentences, no em dashes, no invented numbers, no lorem ipsum. Use the real strings below. Missing facts become a bracketed placeholder.

## Real fixture data (use consistently across every app screen)

Project: "SIMECQ vs Lobos, Sen. M" (a senior men's club game). Video file `simecq-lobos-2026-11-22.mp4`, duration 1:25:39. Playhead at 36:20. Second project "Lobos scouting, 3 games", third "Practice 19 Nov".
A footage frame from this game (1470x826, wide gym shot, orange vs dark green jerseys). Use it in the video area (object-fit: cover) and in Present mode.
Clips (10 in project, total 4:52). Examples:
1. "Horns into early drag" · Offense › Pick & Roll · Q1 · 0:24 · 03:12
2. "Weak-side cut off the stagger" · Offense › Isolation · Q1 · 0:19 · 07:48
3. "2-3 zone, short corner leak" · Defense › Zone Defense · Q2 · 0:31 · 18:05
4. "Transition, early rim run" · Transition · Q2 · 0:22 · 24:40
5. "Box-out miss, #21 crashes" · Rebounding › Offensive Rebound · Q2 · 0:14 · 29:57
6. "Full-court press break" · Defense › Press · Q3 · 0:28 · 36:02
7. "Post seal, left block" · Offense › Post Up · Q3 · 0:26 · 41:15
8. "Turnover on the skip pass" · Turnovers · Q3 · 0:12 · 47:33
9. "ATO: floppy for the corner three" · Special Plays · Q4 · 0:35 · 1:12:20
10. "Man-to-Man, switch everything" · Defense › Man-to-Man · Q4 · 0:41 · 1:19:04
Players: #4 Rui Campos, #7 Tiago Melo, #11 Diogo Sá, #21 Nuno Ferreira, #33 André Pires.

## Real strings

Website (landing, single page; resolve all copy from here):
- Nav: lockup, GitHub icon link, "Download" (→ #download). Mobile: hamburger with 10 guide links + GitHub.
- H1 "Free basketball video analysis tool, built by a coach." Sub: "I got tired of scrubbing through game tapes in VLC, so I built this. Mark plays, organize clips, export folders. That's it."
- Download button: "Download for macOS (Apple Silicon)" with sublabel "1.17.0 • 208 MB" (OS detected; Windows/Linux variants). Under it: "Windows, macOS, and Linux" · "Free & open source". Mac only: "Intel Mac? Download the Intel build" ONLY if an x64 build exists (it does not today; omit).
- Product: caption "The video pane, the scrub bar, and the marking controls. Z marks the start of a clip, M marks the end." Three points: "Mark clips with keyboard shortcuts" / "Z marks the start, M marks the end, Space plays. Arrow keys step one frame." — "Organize with hierarchical categories" / "Nest subcategories under a parent: Pick & Roll and Isolation both live under Offense." — "Export organized clip folders" / "One click exports all your clips into category-based folders. Ready to share with staff or players."
- How it works: "1 Load your game tape" / "Drag in any video file. Create a project for each game, opponent, or practice session so everything stays organized from the start." — "2 Mark the plays that matter" / "Use keyboard shortcuts to set in/out points as you watch. Tag each clip with categories: pick-and-roll, fast break, zone defense, whatever fits your system." — "3 Export and share with your team" / "Export your clip library as organized folders: one folder per category, clips named clearly. Drop them in Google Drive, hand them to an assistant, or play them in the film room."
- Present mode: "Play them back in front of the team" / "Filter to the clips you want and hit Present. They run back to back, full screen, with the clip title and a counter in the corner so you know how many are left. No dragging files into a separate player ten minutes before practice."
- More: "Okay, a few more things." / "The loop is still cut, tag, export. These just make the film room easier." / "Pause the video and draw over the frame, and the markup travels with the exported clip. Tag who is in each clip and a season filters down to one player. The stats tab counts what you have charted, by category and by quarter." / "Now in 11 languages, including Spanish, French, German, Italian, Turkish, and Greek."
- Guides, H2 "Coaching guides" / "Longer pieces on the parts that take practice rather than software." Ten: How to break down game film ("Three passes through a game: load it, mark the plays, export the folders."), Film review for coaches ("A weekly rhythm that fits in one sitting."), Scouting opponents from film ("Read a team's tendencies off their own tape, across more than one game."), A free alternative to Hudl ("What Hudl does that this doesn't, and what this does."), Compared with Inbound Studio ("The closest comparison here. Both run locally; one is €14.99 a month."), Hudl alternatives for basketball ("Five tools compared, including doing it by hand in VLC."), Compared with Kinovea ("Both free. Kinovea measures one movement on Windows; this cuts and tags whole games."), Compared with Hoopsalytics ("Hoopsalytics tags your uploaded games for a quoted price; this is free and stays on your computer."), Compared with Once Sport Analyser ("Once adds live tagging and tracking for €12 to €72 a month; this does the after-game breakdown free."), Shot charts from game film ("Click each shot's spot as you clip it, then filter the chart by player, quarter or play.").
- FAQ, H2 "Questions coaches ask": "Is it really free?" / "Yes. There is no paid tier, no trial and no account. The code is open source under the AGPL-3.0 licence, so anyone can read it on GitHub." — "Does it upload my game film anywhere?" / "No. Videos, clips and projects stay in folders on your own computer. The app goes online only to check for updates, to import a YouTube video when you paste a link, and to send feedback when you write some." — "Does it work offline?" / "Yes, apart from YouTube import and update checks. Cutting, tagging, drawing and exporting all run on your machine." — "Does it run on Mac and Windows?" / "It runs on Windows 10 and later, on macOS 11 and later with an Apple Silicon chip (M1 or newer), and on Linux as a .deb or .rpm package. There is no build for Intel Macs." — "Can I export to Sportscode, Hudl or Excel?" / "Clips export as MP4 files, one folder per category, which you can upload to Hudl, Google Drive or anywhere else. The clip list exports as CSV for Excel or Google Sheets, as JSON, or as a Sportscode-compatible timeline XML. There is no direct upload to Hudl." — "Which video files does it open?" / "MP4, MOV, AVI, MKV, WMV, FLV, WebM and M4V." System requirements: Windows "Windows 10 or later, 64-bit"; macOS "macOS 11 or later, Apple Silicon only"; Linux "64-bit, .deb (Ubuntu 18.04 or later) or .rpm"; Memory and disk "4 GB of RAM (8 GB recommended), 2 GB free plus room for your clips".
- Download band: H2 "Free forever. Open source." + "The film never leaves your laptop." Body "No subscriptions, no feature gates, no data collection. Just a tool that does what it says. If you find a bug or want a feature, open an issue on GitHub." Download button + "View on GitHub". Footnote "Windows, macOS, and Linux · 1.17.0".
- Footer: the 10 guide labels; "Made by kauredo · Built by Vasco Kaufmann"; links Basketball Stats App, Privacy, GitHub, Issues, Releases, Donate, Contact.
- Product screenshots: the site shows the app. For this round, draw the product shot as a simplified but faithful markup rendering of the app workspace in the NEW dark tokens (video frame image, scrub bar, Mark In (Z)/Mark Out (M) row, a few category swimlanes), no radius or shadow, hairline frame. Do not use old screenshots.

App strings (en.json, verbatim):
- Header (60px): mark + "Basketball Video Analyzer" (or the project title), Layout presets caption "Layout" with "Tag" / "Study" / "Scout"; buttons "Select Project", icon toggles "Side panel" / "Bottom panel", "Stats", "Settings", "?" (Keyboard Shortcuts).
- Video section: "Game recording" select + "Add game". Scrub bar with mark-in/out flags. Transport: Play/Pause; back `1m` `30s` `5s`; previous/next frame; forward `5s` `30s` `1m`; time `36:20 / 1:25:39`; "Jump to time (e.g., 1:23:45, 12:30)"; Volume; speed `1x`; replay-drawings menu; pen "Draw on video".
- Hint: "Press Z to mark the start of a clip, M to mark the end." (after Mark In: "Start marked. Now press M where the play ends to create the clip.")
- Mark row: "Mark In (Z)", readout "Mark In: 36:02  Mark Out: --:--  Duration: --:--", "Mark Out (M)", "Clear Marks (Esc)". DESIGN rule: "One accent, one job: the clip being cut right now": the accent covers the marked region, Mark In, Mark Out, the Duration readout and "Create clip". Nothing decorative gets it.
- Bottom panel (Timeline): search "Search clips...", "All Categories" select, list width Narrow/Wide/Full; table columns "#", "Time", "Category", "Title", "Notes", "Duration", "Status" (Keep / Cut / Review). Visual timeline: "Duration: 1:25:39  Current Time: 36:20", zoom, ruler, one lane per category with colour marker, name, "(n)" count, coloured clip blocks, playhead; legend "Selected clip", "Current position".
- Side panel (Clip Library): "Clip Library", "10 clips", view "Cards"/"Table", buttons "Present", "Open Clips Folder", "Share project", primary "Export Clips ▾". Filter bar: "Search clips...", "Filter", sort, summary "10 of 10 · 4:52". Cards: thumbnail with duration badge, title, category tags filled with the category colour, notes, date, actions "Jump to source video", "Play clip", "Delete clip".
- Select Project (modal over the empty workspace, opens on launch): title "Select Project"; actions "Create New Project" / "Start with a new video file" and "Open shared project" / "Open a folder another coach shared, or a project you saved earlier"; "Import from YouTube or Vimeo", input "Paste a YouTube or Vimeo link...", button "Download", disclaimer "This relies on YouTube and Vimeo and may not always work."; "Recent Projects" "3 projects"; rows: name, video file name, "Last project opened: 22 Nov 2026" (first) / "Last opened: <date>", "Created: <date>", rename (pencil) and delete (trash). Behind it the empty workspace: "Load a Video to Start Cutting Clips" / "Select a basketball game video to begin creating clips for your team".
- Present mode: full screen, black backdrop `#000`, the clip plays; overlay "Clip 4 of 10", clip title "Transition, early rim run", its category chip (Transition, green), controls "Previous clip", "Next clip", "Auto-advance to next clip", exit. It is shown on a TV/projector in a film room: readable from 5 metres.
- Shortcuts: Space Play/Pause; Z start; M end; Esc clear; ←/→ 5s; Alt+←/→ 30s; Cmd/Ctrl+←/→ 1m; Shift+←/→ frame; 1-9 quick tag.

Won't-dos (do not design these): per-clip hover preview on the timeline, side-by-side compare, slow-mo, live phone tagging, highlight reel with title cards, cloud/link sharing, a Pro tier, a download-count badge, testimonials, KPI tiles.

## Round 1 addendum (binding from now on)

- Fixture change: clip 6 "Full-court press break" is at 34:10 (Q3), not 36:02. The coach's new Mark In at 36:02 is a fresh clip.
- Shortcut fact: ← / → seek 5 seconds; Shift + ← / → step one frame. "Arrow keys step one frame" is wrong copy.
- Keycaps are one component everywhere: a hairline box (1px, strong-rule colour), IBM Plex Mono, used under transport controls, in hints ("press [M]") and in the site's product shot.
- Mark In / Mark Out use bracket icons [ and ], not flags.
- No feature may be lost (see the ledger's inventory). Panels show their drag handles; Tag/Study/Scout presets, panel toggles, both clip searches (each labelled by the list it filters) stay.
- Brand assets, uploaded (use with `background: url(...) repeat` in a `<helmet><style>` class rule, never inline style, never data: URIs):
  - Net pattern on ink, brand strength (diamonds #50483C on #1B1813), 80×48 tile
  - Net pattern on ink, subtle (diamonds #2C2821 on #1B1813), for app surfaces
  - Net pattern on paper (diamonds #E5DFD1 on #F6F2EA)
  - The playhead-on-track device (a 4px ink bar with a round accent playhead) is the brand's progress/loading shape.
  Use the mark and pattern where they do a job (empty states, the empty workspace, the ink download band, the footer, progress), never as wallpaper behind working UI.
- Motion: subtle CSS only, in `<helmet><style>` `@keyframes`. Durations 120 ms (hover, press), 200–240 ms (panels, popovers, toasts), easing cubic-bezier(.2,.8,.2,1). Allowed loops are slow and tied to meaning (the marked region growing with the playhead, the playhead advancing, a progress playhead). Every animation sits inside `@media (prefers-reduced-motion: no-preference)`. The static screenshot must look correct at any frame (use `animation-fill-mode: both` and a sensible start state).

