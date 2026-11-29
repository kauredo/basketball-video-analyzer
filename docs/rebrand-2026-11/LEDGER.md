# Ledger: BVA rebrand, site and app


## Settled

- Full swap to the brand package palette: rust #AD430D on paper, orange #FF964F on ink; teal #0B7972 and plum graphite retired. (User, 2026-11-28)
- App keeps light and dark themes; dark is the default. (User, 2026-11-28)
- App screens in scope: main workspace, Select Project, Present mode. (User, 2026-11-28)
- Default category "Offensive Rebound" moves from #D06125 to #0B7972: the old colour sat ΔE 11.8 from rust and 19.1 from orange, under the 22 minimum; the new one is ΔE 25.4 from its nearest neighbour. (Verified, 2026-11-28)
- Mark, wordmark (pause-bar "ll"), lockups, app icon and favicon come from marketing/brand-package unchanged. (Brand package, approved earlier)
- App type: IBM Plex Sans body and Plex Mono for numbers, keycaps, timecodes and micro-labels, because the app ships Greek; Space Grotesk only for the project title and panel headings. Site type: Space Grotesk + DM Sans. (DESIGN.md + brand guide)
- Hairline system: 1px rules on full-bleed bands, no cards, no shadows, radii ≤1px, no fills that are not functional, each band one job. (DESIGN.md "Scorebook")
- One accent, one job: in the app the accent marks the clip being cut (marked region, Mark In, Mark Out, Duration, Create clip); nothing decorative gets it. (DESIGN.md)
- Category colour is data; the UI never borrows it; category pairs stay ≥ ΔE 22 apart. (DESIGN.md)
- Keep-list: "Mark In (Z)" / "Mark Out (M)" printed on controls; the └ glyph on subcategory chips; per-category swimlanes; the Q1–Q4/OT row; first-person voice on the site; the YouTube disclaimer; Space Grotesk on warm paper for the site; the Select Project screen. (design-system.md)
- Red only for what destroys; "Clear Marks (Esc)" stays muted. (DESIGN.md)
- Won't do: timeline hover preview, side-by-side compare, slow-mo, live phone tagging, highlight reel, cloud sharing, Pro tier, download-count badge, testimonials (until a coach offers one), KPI tiles. (audit-2026-11.md)
- Copy: plain sentences, no em dashes, no invented numbers. Macs are Apple Silicon only; no Intel build. (website CLAUDE.md, FAQ)

- Picks: website = B (tape insert, track list) with C's product-first opening and without B's ink spine; app = A (quiet) with C's printed keycaps under the transport controls. Select Project and Present mode are open per screen across A/B/C. (User, 2026-11-28)
- Nothing shipped 1.14.0 to 1.17.0 (24 to 28 Nov 2026) may be lost. Checklist, checked on every board every round (User, 2026-11-28):
  1. Layout presets Tag / Study / Scout in the header, with the "(edited)" dot state (1.15.0)
  2. "Game recording" select + "Add game": several recordings per project (1.14.0)
  3. Clip Library: one "Filter" button (Category / Player / Status popover), sort, removable chips, "10 of 10 · 4:52" summary (1.15.0)
  4. Cards: title and notes edited in place (1.15.0)
  5. Bottom clip list: List width Narrow / Wide / Full, whole titles at Wide and Full (1.15.0)
  6. "Share project" in the library header; Export menu keeps Video Files, Zip to Share, CSV / JSON, Save project, Sportscode XML (1.16.0)
  7. Readable clip table with Status Keep / Cut / Review; Table view with bulk bar (1.16.0)
  8. Create Clip stays a modal (roomier since 1.16.0) with Title, Notes, Quarter Q1–OT, Categories, Players, Court location
  9. Video error state: "Make a playable copy" / "Locate video" (1.17.0); a state for the build, not on the default board
  10. Select Project: "Open shared project" action, review of a returning project's changes (1.16.0)
  11. Select Project rows: rename in place (pencil), "Last project opened" on the first row, "Video missing" badge (1.14.x)
  12. Resume playback on reopen; stats court-map dot opens its clip (behaviour, keep in the build)

- No feature of the app is lost, of any age. The full inventory, from the code at 1.17.0 (User, 2026-11-28): layout presets Tag/Study/Scout with "(edited)" and click-to-restore; side and bottom panel toggles (Cmd/Ctrl+1/2) and drag-to-resize handles on both panels; game recordings picker and Add game; video error state with "Make a playable copy" / "Locate video" and its progress; scrub bar with mark flags and saved-drawing pins (drawing timing, remove); transport (play, 1m/30s/5s back and forward, frame step, time readout, jump to time, volume, speed 0.5x–2x, saved-drawing replay length Off–10s, draw toggle); contextual hints; Mark In / Mark Out / Clear Marks; quick tag 1–9; drawing toolbar (freehand, arrow, line, rectangle, circle, text, three widths, undo, clear all, save annotated image, save drawing to this moment, clear & play, done, move, minimize) and drawing replay; bottom clip list (its own search, category select, Narrow/Wide/Full, columns incl. Notes and Status); visual timeline (zoom, ruler, one lane per category incl. parents, marker shapes, legend); Clip Library (Cards/Table, Present, Open Clips Folder, Share project, Export menu of five, Filter popover with category/player/status, sort by date/duration/title both ways, removable chips, summary); cards with inline title/notes edit, category tags, jump to source, play, delete; table bulk bar (add category, set status, delete, clear); empty states, hints, donation nudge, export-by-category section; Select Project (create, open shared, YouTube/Vimeo import, recent projects with rename, delete, video missing, last opened); Video Project Chooser; Create Clip (title, notes, quarter, categories with select all/clear, players, court location); Settings (11 languages, dark/light, quick start guide, key bindings, category manager with subcategories and colour swatches, category presets = templates save/load, players, about, reset database); Keyboard Shortcuts; Stats (overview, court map with click-to-clip, player/quarter/category filters, save as image, scouting report PDF, game picker); Send Feedback; Instructions; Present mode (previous/next, auto-advance, counter); Share project; Open shared project with review of changes; toasts; confirm dialogs. The canvas draws three screens; everything else is restyled with the same system in the build, so the System board must cover the parts they need.
- Two "Search clips…" fields stay (the bottom list and the Clip Library each filter their own list); the fix is labelling, not removal. (Follows from the no-feature-loss rule; critics R1 wanted one removed)
- Brand use: the mark, the net pattern (80×48 diamond tile) and the playhead-on-track device appear wherever they do a job: empty states, the app's empty workspace, the site's ink download band and footer, loading/progress. Subtle motion is part of the system; every animation honours prefers-reduced-motion. A System board on the canvas holds tokens, type, components and motion. (User, 2026-11-28)

- Round 1 changes (R1-a1..a12, R1-w1..w10) won the blind A/B on all four boards: app dark 7.5 vs 6.5, app light 7.5 vs 6.5, site desktop 7.5 vs 5.5, site phone 7.5 vs 6.0. (Blind ranking, round 1) The A/B judge noted the new workspace lost the "In" flag on the scrub bar and wraps the hint onto two lines; the new site repeats Drawing / Player tags / Stats in the features and in "Okay, a few more things".
- Select Project and Present mode, blind ranking round 1: Projects B 7 > A 6.5 > C 5 (B: last night's game leads; A: cleanest craft but start-new first); Present A 7.5 > B 7 > A-? C 6 (A: sentence order and readable from 5 m; B: bigger footage). Both within a point: the owner picks.

- Select Project = App B's two-pane launcher (last night's game leads). Present mode = App A's caption band. (User, 2026-11-28)
- Site copy: drafts are on Website D for the owner to approve before anything ships (User, 2026-11-28). Drafts, round 2: H1 "Break down game film on your own laptop."; sub gains "I'm a basketball coach." and "free video analysis tool" (keywords move from the H1 to the sub); "Okay, a few more things" section removed, its contents already in the feature list, 11 languages added there; closing band "Free, and the code is public." / "Your film stays on your computer." / "There is no account and no paid version, and the code is on GitHub under the AGPL. If something breaks or you want a feature, open an issue there."; footer "Made by Vasco Kaufmann (kauredo on GitHub)"; "Basketball Stats App (my stat-keeping app)". Snapshot of the old copy: Web-D.r2.

- Round 2 A/B: workspace dark won 7.5 vs 6.5; Select Project won 8.0 vs 6.5; site desktop won 8.0 vs 7.0; site phone won 8.0 vs 6.5. Light workspace tied (7.5 new vs 7.0) and Present tied (8.0 new vs 7.5); in both the judge credited the old version with one element only, so those two changes were reverted and everything else kept (the shared workspace changes had won on dark). Carry-overs the judge named: FAQ grid gap after the Mac/Windows question moved; "It runs on a laptop or desktop, not on a phone." appears twice on phone. (Blind ranking, round 2)

- Round 2 copy drafts approved as the site copy; critics may still flag single lines. (User, 2026-11-28)
- └ stays in tree views (timeline lanes, category manager); single-line paths on cards, tables and the site use "Offense › Pick & Roll". The design-system.md keep-list gets amended in the build. (User, 2026-11-28, after 3/3 critics)
- Clip status "Cut" is renamed "Discard": Keep / Review / Discard. All 11 locale files change in the build. (User, 2026-11-28)

- "That's it." stays in the hero sub. (User, 2026-11-28, after 3/3 critics)
- Net pattern on the site: the large mark in the ink download band with the net's knots hanging only under the hoop (net-hoop) won the blind ranking, desktop 8 vs none 6, perforation 4, strips 3; phone 7 vs none 6. Winner's notes: taper the knot column and end it inside the band; on phone shrink the mark to about 140–150px. The same principle replaces the pattern field in the app's empty video well. (Blind ranking, round 3)
- New default category palette, APPROVED by the owner 2026-11-28 (new projects only; existing projects keep their colours). Families by hue so children sit near their parent; every pair ≥ ΔE 25.3 (CIE76); every colour ≥ 3:1 on ink #1B1813 and paper #F6F2EA; none within ΔE 35 of rust or 28 of orange/greys:
  Offense #9947A0 Plum; └ Pick & Roll #DF5D9F Pink; └ Isolation #B477AC Orchid; └ Fast Break #776CD0 Violet; └ Post Up #945665 Mauve;
  Defense #148EF1 Blue; └ Man-to-Man #3593C9 Steel blue; └ Zone Defense #656392 Slate; └ Press #0B7E8C Teal;
  Transition #1E5CF5 Royal blue (was #06954C Green; recoloured by the owner 2026-11-29 so it stays apart from the Rebounding greens for colour-blind viewers);
  Rebounding #73972B Leaf; └ Offensive Rebound #489A7B Sea green; └ Defensive Rebound #5C6F35 Olive;
  Turnovers #E05E6B Coral; Special Plays #9D810C Ochre. Uncategorised stays #7F7F7F.

## Rejected

- R2-a11 light theme: paper around the video with ink only behind the 680px frame. Lost to the dark viewer well (the judge: Resolve and Final Cut keep a dark well around the picture). Light keeps an ink #1B1813 video band.
- R2-r3 Present: category as a small colour block plus paper text. Lost to the filled category chip, which reads better from 5 m. Present keeps the filled chip (ink text on the category colour).
- R3-p1/p2/p3 Select Project as one change (lost 6.5 vs 7.5): an Open button on every row (three identical Opens dilute "pick up last night's game"; only the first row gets a filled Open) and the empty state moved to the top of the well where it shows past the scrim with its own Select Project button. The board was restored to r3. The "Last opened" label with a "Last project" tag and the current empty-workspace strings may be retried alone.

- Marked region shapes that lost the round 4 side-by-side: a full-height accent rule at In beside the playhead with the duration pill in a lane (read as two playheads, 3/10); a "[" bracket drawn in a lane with the pill right of the playhead (read as an existing clip, 4/10); text-only readout with nothing on the timeline (5/10).

Round 3 A/B: workspace dark won 7.5 vs 6.5; light won 7.5 vs 6.5; Present won 8.5 vs 7.0 (idle state: only clip, count, chip on the TV); site desktop won 7.5 vs 6.5; site phone won 7.5 vs 6.5; Select Project lost (above). (Blind ranking, round 3)

## Applied

Round 1 (median 6: 6, 6, 6). App A workspace, dark and light:
- R1-a1 Video bigger: delete the timeline's "Duration / Current Time" header line (repeats the transport); move the hint into the mark row in place of the empty readouts; video to roughly 700px wide. (3/3)
- R1-a2 Parent lanes: Offense, Defense, Rebounding get their own lanes above their children so └ hangs from something; cards print the muted parent before └. (3/3)
- R1-a3 Export Clips becomes a hairline button with chevron, like Filter. (3/3)
- R1-a4 Marked region from Mark In to the playhead tinted in the accent at low opacity on scrub bar and timeline. (2/3)
- R1-a5 Mark In / Mark Out icons: [ and ] brackets instead of one flag for both. (3/3)
- R1-a6 "Layout" stops looking like a disabled tab: a micro-label with a divider, off the tab baseline. (3/3)
- R1-a7 Clip Library icon buttons get their real labels: "Open Clips Folder", "Share project". (3/3)
- R1-a8 Cards drop the repeated "22 Nov 2026"; cards show clip Status (Keep / Cut / Review). (3/3 date, 2/3 status)
- R1-a9 Fixture: clip 6 "Full-court press break" moves from 36:02 to 34:10, so the new Mark In at 36:02 is not a re-cut. (3/3)
- R1-a10 Legend "Selected clip" swatch is an outline, not Post Up pink. (2/3)
- R1-a11 Icons: draw toggle becomes a marker stroke, not a pencil; the drawings-replay control shows "Drawings 4s" in text, not a refresh arrow; frame step becomes "1f" text buttons in the 5s/30s/1m family. (2/3 each)
- R1-a12 Keycaps get a hairline box everywhere (app transport, hint, site mock), one component drawn one way. (3/3)
Round 2 (median 6.5: 6.5, 7.0, 6.5; set grew to six screens, trend breaks here). Applied:
App workspace (dark + light):
- R2-a1 Parent lane counts roll up their children: "Offense (3)", not "(0)". (3/3) Build note: the app counts exact matches today.
- R2-a2 Live Duration readout in the accent next to "Mark In: 36:02" ("0:18"); hint shortened to one line "Press [M] where the play ends." (2/3) Build note: new string in 11 locales.
- R2-a3 Bottom toolbar: list controls (search, category, list width) sit over the clip list column; zoom over the timeline; the legend moves into the timeline ruler area and is drawn with the real playhead line and selection outline, not a checkbox square. (3/3)
- R2-a4 The two searches keep their places and get distinct placeholders: "Filter this list" (bottom clip list), "Search library" (Clip Library). (3/3)
- R2-a5 Drawing replay control reads "Replay drawings 4s". (3/3)
- R2-a6 Clip Status drawn as a small control (dot + word, clickable affordance), not grey metadata. (3/3; the word "Cut" itself is the owner's call)
- R2-a7 "Layout" label to text-2 contrast with a colon-free micro-label and divider (second time this element is flagged: if it fails again, contested-element side-by-side). (2/3)
- R2-a8 Quarter row in the mark row labelled as belonging to the clip being cut ("This clip"), so it does not read as a filter. (2/3)
- R2-a9 Thumbnails vary (different crops of the frame) so cards stop looking generated. (2/3)
- R2-a10 Resize handles drawn as handles (centred grip on the full divider), not floating ticks. (3/3 saw them as artefacts)
- R2-a11 Light theme: video surround is ink #1B1813 sized to the video area, not a pure-black slab. (2/3)
Select Project:
- R2-p1 Row metadata on one aligned two-column grid, "Last project opened" kept on row 1 (it is a shipped feature), spacing fixed. (3/3)
- R2-p2 Rows show "Open" on the first and hovered row and are whole-row targets; pencil and trash separated and quieter. (3/3)
- R2-p3 Right pane: three rows in one pattern, Import gets an icon and aligns; sentence case inside the modal; import button says "Import". (3/3, 2/3) Build note: string changes.
- R2-p4 "Video missing" badge gets a "Locate video…" action (the shipped Locate video feature). (2/3)
Present:
- R2-r1 Footage and caption band centred as one block with a top margin. (3/3)
- R2-r2 Progress segments 6–8px; played paper ~60%, upcoming ~18%, current orange. (3/3)
- R2-r3 Category chip readable from 5 m: paper text with a solid category-colour block beside it. (2/3)
- R2-r4 Auto-advance switch shows its state (filled track + "On"). (3/3)
Website D:
- R2-w1 Present band redrawn as the real Present screen (letterboxed, segmented bar, caption band); copy "a counter in the corner" redrafted. (3/3)
- R2-w2 Lower half: one H2 size and rule treatment for Guides, Compared with and Questions; the FAQ "Does it run on Mac and Windows?" answer folds into System requirements; "Compared with" becomes a compact row of names. (3/3) Build note: FAQPage JSON-LD follows the FAQ list.
- R2-w3 Feature column flattened to one tier; feature copy redrafted in the first-person voice (drafts for the owner); the duplicated shot-chart sentence and "Stats tab" jargon gone. (3/3)
- R2-w4 Guides intro redrafted without the antithesis. (3/3, draft)
- R2-w5 Phone: track listing keeps "In · Length" labels and quarter; footer grouped under Guides / Compared with / Project at 44px rows; hero caption matches the phone crop. (3/3, 3/3, 2/3)
- R2-w6 Track listing: the ▶ and progress line become a plain "On screen below" marker tying row 4 to the Present band, no fake play affordance. (3/3)
- R2-w7 Under Download: "Also for Windows and Linux" links, no duplicate macOS link; Intel note stays in the FAQ. (3/3)
- R2-w8 FAQ fact: the app imports from YouTube or Vimeo, not only YouTube. (1/3, verified fact)
- R2-w9 Track row highlight stays inside the column. (finish, cheap)
Not applied, owner's call: └ inline on cards vs › (keep-list names └ on chips); renaming the status "Cut"; default Offense/Press hues near rust on paper (ΔE 22.7 / 39 from rust, rule passes); "That's it." in the hero sub.
Contested next round: the net pattern bands on the site (3/3 read them as wallpaper; the owner asked for the pattern) go to a blind side-by-side with alternatives.
Finish (PRODUCTION.md): hero product shot text renders at 8–9px; capture at 2x.

Round 3 (median 7.5: 7.5, 7.5, 7.0). Applied:
Workspace (dark + light):
- R3-a1 Marked region from Mark In to the playhead filled with a translucent accent band across the lanes and ruler, with a small "0:18" tag; solid accent rule only at In. (2/3)
- R3-a2 Status glyphs share no shape with swatches: Keep ✓, Review ?, Discard ⊘ (no ×). (3/3)
- R3-a3 Light: selected rows get a 2px ink left rule and a firmer fill (not the accent). (2/3)
- R3-a4 Skip buttons carry direction: −1m −30s −5s −1f / +1f +5s +30s +1m. (2/3)
- R3-a5 The legend leaves the lane column: a small "?" key on the timeline header opens it (the legend stays, it is a feature). (2/3; third shape for this element)
- R3-a6 The quarter row leaves the mark row; quarter is set in the Create Clip modal, where it ships. (2/3, twice: it read as a filter even with "This clip")
- R3-a7 Parent lanes draw their children's clips as outline ticks, so "Offense (3)" shows where the three are. (2/3)
- R3-a8 Drawing replay control reads "Drawings stay 4s". (2/3, third time)
- R3-a9 New default palette (owner's request) on lanes, cards and swatches.
Select Project:
- R3-p1 Scrim near-opaque; the empty workspace behind uses the current strings ("Filter this list", "Search library") and shows the mark with its net instead of a pattern field. (3/3)
- R3-p2 "Last opened" on every row; the first row keeps its job with a small "Last project" tag. (3/3; keeps the shipped feature)
- R3-p3 "Open" on every row (quiet until hover), delete set apart at the far end. (3/3)
Present:
- R3-r1 The board shows the idle state: controls and the auto-advance toggle hidden after 3 s without pointer movement; progress bar, count, title and chip stay. (2/3) The switch drawing is fixed on the System board (knob right + filled track when on).
- R3-r2 Chip text ink, bold, larger; new palette green. (2/3)
Website D:
- R3-w1 Hero product shot redrawn from the current app (Duration readout, one-line hint, −/+ skips, no quarter row, new palette) and given more of the row. (3/3)
- R3-w2 "Compared with" in the body becomes one line of linked names; the footer keeps the full list. (3/3)
- R3-w3 Present band text top-aligned with the frame; the band shows the filled chip. (3/3, consistency)
- R3-w4 Net-hoop download band adopted, with the winner's notes. (blind ranking)
- R3-w5 FAQ fact: offline answer lists YouTube or Vimeo import, update checks and sending feedback; the FAQ grid has no hole. (3/3, 3/3)
- R3-w6 Phone: three full-width platform rows ≥ 44px in the closing band; GitHub becomes a text link; the "runs on a laptop" line appears once. (2/3, 3/3)
- R3-w7 Phone footer in two columns with 44px rows, groups kept. (2/3)
- R3-w8 Mono text uses IBM Plex Mono (it was falling back to a system face). (finish, cheap)
- R3-w9 New palette on the track list squares.
Owner calls this round: new default palette (proposed above); "That's it." kept.
Facts to check in the build (PRODUCTION.md): macOS 11 and Ubuntu 18.04 against the shipped Electron version.

Round 4 (median 7.5: 7.5, 7.5, 7.5). Applied:
Workspace (dark + light):
- R4-a1 The timeline legend key reads "Legend", not "?" ("?" meant help, legend and Review on one screen). (2/3)
- R4-a2 Drawing controls as two labelled controls: a "Draw" button with a marker icon, and a select "Drawings on screen: 4s ▾". (3/3; fourth time this element is flagged)
- R4-a3 Clip Library header shows one count: "10 of 10 · 4:52" beside the title; "10 clips" goes. (2/3)
- Contested: the marked region on the timeline (third and fourth shape asked for: ruler band, auto-zoom while marking, bracket cap at In). Blind side-by-side with the incumbent and a text-only version.
Select Project (retry of the parts that did not cause the round 3 loss):
- R4-p1 Empty workspace behind the scrim uses current strings and controls; its empty-state text sits under the modal, never past it; the tiled diamond field is replaced by knots hanging under the mark. (3/3)
- R4-p2 "Last opened" on every row; the first row keeps its job with a "Last project" tag; only the first row has a filled Open; the trash shows on row hover only. (3/3)
- R4-p3 "Recent projects 3" (no "projects" repeated); no dead strip under the last row. (finish, 2/3)
Present:
- R4-r1 The category chip moves onto the "Clip 4 of 10" line at about 60% of the title height, so the title reads first. (3/3)
Website D:
- R4-w1 Footer: "Hudl alternatives for basketball" moves under Guides (it is a five-tool roundup); "Compared with" lists one page per product. (3/3)
- R4-w2 Closing band mark 140–160px, aligned with the button row (desktop) and above the H2 on phone; no dead ink. (2/3; the ranking judge flagged the two-logo stack too)
- R4-w3 Phone platform rows use → and say what they open ("Windows · .exe", "macOS · .dmg, Apple Silicon", "Linux · .deb or .rpm"), not a download-to-this-device glyph. (3/3)
- R4-w4 Feature list: the first four items at full size, the other five as a two-column small-print block. (2/3)
- R4-w5 Hero clock and Duration read 36:20 / 0:18 at rest, matching the app; only the fill animates. (3/3)
- R4-w6 Present band's auto-advance switch drawn correctly (knob right, filled track, "On"). (2/3)
- R4-w7 Guides intro line cut (it restated the heading and the four titles). (2/3, a single line of approved copy with a concrete reason)
- R4-w8 Download sublabel "Apple Silicon (M1 or newer) · 1.17.0 · 208 MB". (2/3)
- R4-w9 Stray knot dot in the phone closing band removed. (finish)
Round 4 results: marked-region side-by-side won by auto-zoom (8) over ruler band (7), text-only (5), bracket in lane (4), incumbent full-height rule (3); winner's fix: the "0:18" tab sits on the ruler spanning 36:02 to the playhead. Settled: while marking, the timeline zooms in around the playhead so the region is at least ~70px, and returns to the previous zoom on M or Esc (build note: new behaviour, additive). A/B: workspace dark won 7.6 vs 6.9, light 7.5 vs 6.8, Select Project 7.6 vs 6.6, Present 7.6 vs 7.0, site phone 7.5 vs 6.9; site desktop tied 7.6 vs 7.3 (the judge preferred the old large mark in the closing band on desktop): the large mark returns on desktop only, phone keeps 146px. (Blind rankings, round 4)
Owner calls this round: the default preset has both Offense › Fast Break and top-level Transition (2/3 say coaches see one play with two homes) and Transition's green sits next to the Rebounding greens (2/3). Not applied.
PRODUCTION: "Court map" (app) vs "Shot charts" (guide title, SEO URL) name mismatch.

Website D:
- R1-w1 Hero keeps product first but crops the mock on a real boundary (header, video, scrub, transport, mark row), no mid-word clipping; H1 and Download beside it, Download above y 700 at 1280. (3/3)
- R1-w2 "How it works" band removed (repeats the features); the empty column beside the track listing gets drawing, player tags, stats tab and shot charts, one real line each from the existing copy. (3/3)
- R1-w3 Phone: no macOS installer offered to a phone; a line that it is a laptop app plus the three platform links. (3/3)
- R1-w4 Phone hero: video plus Mark In/Out row only, inside the gutters, legible; caption directly under it. (3/3, 2/3)
- R1-w5 Guides split into two lists, coaching guides first and "Compared with" second, so the page does not read as a link farm; no guide removed. (3/3 objection; the content stays)
- R1-w6 Copy fact: "Arrow keys step one frame" is wrong (← → seek 5 s; Shift + ← → step a frame, per the app's shortcut list). Site mock and copy fixed. (3/3, verified in en.json)
- R1-w7 Short rule above "Okay, a few more things" runs the full grid width. (3/3)
- R1-w8 "Windows, macOS, and Linux" under Download become links. (2/3)
- R1-w9 Download label "Download for Mac" with "Apple Silicon · 1.17.0 · 208 MB" under it, so it never wraps. (3/3)
- R1-w10 Track listing ▶ moves to clip 4 (the clip shown in the Present band), dropping "at 36:20". (3/3 via the data contradiction)
