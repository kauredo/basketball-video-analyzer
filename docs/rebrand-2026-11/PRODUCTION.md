# Production checklist (for the real build)

## Must not regress
- Build on current main of app (1.17.0) and website. Restyle tokens and components in place; do not rewrite components from the mocks. Every item in the ledger's 1.14.0–1.17.0 checklist must still work after the restyle.

## Real bugs the loop found in shipped code/copy
- Website copy says "Arrow keys step one frame". In the app ← → seek 5 s and Shift + ← → step a frame. Fix the site string (index.astro product points) and the app's placeholder shortcut list in VideoPlayer.tsx (it also says ← / → step one frame).
- DownloadButton on a phone: check what an iPhone gets. iOS user agents contain "like Mac OS X", so platform.ts may offer the macOS DMG to a phone.

## Owner decisions that change shipped strings or behaviour
- Status "Cut" → "Discard" in all 11 locales (status value in the DB can stay "cut"; only the label changes).
- Single-line category paths use "Parent › Child"; └ stays only in tree views. Amend the keep-list in website/docs/design-system.md.
- New strings: "Press M where the play ends." hint, "Filter this list" / "Search library" placeholders, "Replay drawings 4s", "This clip" label on the quarter row, "Import" button, "Locate video…" next to "Video missing", sentence case inside Select Project. All 11 locales.
- Parent lanes show roll-up counts (parent + children); today the timeline counts exact matches only.
- Site: approved copy (round 2 drafts in work/COPY-r2.md and the ledger). FAQ answer about Mac and Windows folded into System requirements: keep the FAQPage JSON-LD in step with the visible FAQ.
- Site FAQ: "import a YouTube or Vimeo video" (live copy says YouTube only).

## New behaviour the boards specify (additive)
- While marking (after Z), the timeline zooms in around the playhead so the region is at least ~70px wide, labelled "Zoomed in to mark", and returns to the previous zoom on M or Esc. The "0:18" duration tab sits on the ruler from Mark In to the playhead.
- Present mode hides its controls, the exit button and the auto-advance toggle after 3 s without pointer movement (200 ms fade); keyboard focus brings them back.
- Parent lanes roll up counts and draw children's clips as outline ticks.

## Polish the final ranking suggested (not yet on the boards)
- Workspace: an "In" tick at 36:02 on the scrub bar under the video.
- Select Project: "Create new project" as the second-strongest control (outlined button).
- Present: a larger picture now that no controls sit on screen.
- Site: crop the hero shot to video + mark row and show it larger (its UI text is 7–8px at 1280).

## Owner calls
- Settled 2026-11-29: the default preset keeps both Offense › Fast Break and top-level Transition.
- Settled 2026-11-29: Transition moved from green #06954C to royal blue #1E5CF5, which sits far from the Rebounding greens under deuteranopia and protanopia.

## Finish (no design choice fixes these)
- ⇧ ⌥ ⌘ glyphs drawn at 10–11px look like ◇ in Plex Mono; ship real keycap glyphs at 2x or an icon set.
- The 8px "Video Analyzer" line of the lockup blurs in a 56px nav; use the mark plus a larger single-line name below ~200px lockup width.
- Site Present-band still and hero frames are soft (upscaled 1470px source); export real 2x captures.
- Thin net strokes of the mark at 24px in the app header; use the small-size cut.
- Small hover icons (about 12px) on library rows; real targets need 28px+.
- Default category palette: Pick & Roll / Zone Defense, Man-to-Man / Offensive Rebound, Post Up / Turnovers sit close for colour-blind users. Lanes need a second signal (the marker shapes the app already cycles).
