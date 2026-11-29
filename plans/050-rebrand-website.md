# Plan 050: Rebrand the website: fix the copy facts, swap teal for rust and orange, rebuild the homepage, rewrite the design docs

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report, do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **This plan is four stacked PRs in the website repo**, one per stage, in
> order. Each stage builds and passes on its own. Finish a stage (its Done
> criteria all hold) before starting the next one, and branch each stage off
> the previous stage's branch.
>
> **Drift check (run first, inside the website worktree from the Precondition)**:
> `git diff --stat 43b2d9d..HEAD -- src public scripts tailwind.config.cjs package.json docs README.md CLAUDE.md LICENSE`
> At the start of Stage 1 this must print nothing. If it prints anything,
> compare the "Current state" excerpts below against the live files; on a
> mismatch, treat it as a STOP condition. At the start of Stages 2 to 4 it
> will show the earlier stages' changes. That is expected.

## Status

- **Priority**: P1
- **Effort**: L (four PRs: S, M, L, M)
- **Risk**: MED (the homepage is rebuilt; the download button's logic changes; SEO artefacts must survive)
- **Depends on**: none. The app's own rebrand is separate work; nothing here waits on it.
- **Repo**: `website` (`kauredo/basketball-video-analyzer-website`). The plan lives in the app repo's `plans/` because that is where all plans live; every command below runs in the website repo.
- **Category**: direction
- **Planned at**: website `origin/main` commit `43b2d9d`, app commit `12c8166` (1.17.0), 2026-11-28
- **Design spec**: canvas https://claude.ai/artifact/Bc3Q2xrvhBm6N2ctGR1Mn5 (open the Final page). The local copy is the source of truth for this plan, at `/Users/kauredo/code/personal/basketball-video-analyzer/marketing/rebrand-canvas/` (called `CANVAS/` below) and the brand package at `/Users/kauredo/code/personal/basketball-video-analyzer/marketing/brand-package/` (called `BRAND/` below). Neither folder is in a git repo; read them, never edit them.

## Why this matters

The site still wears the retired teal and a basketball mark that the brand
package replaced. The owner approved a rebrand on 2026-11-28: rust `#AD430D`
on paper, orange `#FF964F` on ink, a backboard-and-playhead mark, and a new
homepage that opens on the product. The design loop also found three shipped
bugs that cost coaches today. The site says "Arrow keys step one frame" when
the arrows skip five seconds. The FAQ says the app only goes online for
YouTube when it also does Vimeo, update checks and feedback. And an iPhone
visitor gets a "Download for macOS" button for a DMG their phone cannot run,
because iOS user agents contain "like Mac OS X" (an Android visitor gets the
Linux `.deb` for the same reason). Stage 1 fixes those on the current design
so they ship even if the rest waits.

## Precondition (check before Stage 1)

The local checkout at `/Users/kauredo/code/personal/basketball-video-analyzer/website`
is on branch `chore/license`, which is behind `origin/main`. **Do not check it
out, reset it or commit on it.** Work in a separate worktree cut from
`origin/main`:

```
git -C /Users/kauredo/code/personal/basketball-video-analyzer/website fetch origin
git -C /Users/kauredo/code/personal/basketball-video-analyzer/website rev-parse --short origin/main
git -C /Users/kauredo/code/personal/basketball-video-analyzer/website worktree add -b fix/site-facts-phone-download /Users/kauredo/code/personal/basketball-video-analyzer/website-050 origin/main
```

- Expected: `rev-parse` prints `43b2d9d` (or a newer sha; if newer, run the
  drift check and compare excerpts). The worktree exists at
  `/Users/kauredo/code/personal/basketball-video-analyzer/website-050`
  (called `WT/` below). Every relative path in this plan is relative to `WT/`.
- Run `npm ci` in `WT/` (a new worktree has no `node_modules`).
- **STOP** if `git -C WT log --oneline -1` is not on top of `origin/main`.

## Current state (at website `43b2d9d`)

### Files in play

| File | Role |
|---|---|
| `src/pages/index.astro` (546 lines) | The homepage: three JSON-LD objects, the FAQ array, every band. Rebuilt in Stage 3. |
| `src/components/features/DownloadButton.tsx` (166 lines) | The one React island. Used on the homepage twice and on all 10 guide pages once each. |
| `src/utils/platform.ts` (116 lines) | `detectPlatform`, `getRecommendedDownload`, labels, file sizes. |
| `src/utils/platform.test.ts` (62 lines) | **Already exists**, 4 tests. It is not in the test command that `CLAUDE.md` and `README.md` print; this plan adds it there. |
| `src/types/github.ts` | `Platform` union (line 39). |
| `src/components/ui/Navbar.astro` | Fixed 56px bar, ball mark, mobile disclosure menu listing every guide. |
| `src/components/ui/Footer.astro` | Flat guide links plus a project link row. No logo today. |
| `src/components/ui/HeroStage.astro` (165 lines) | The scroll-stage ball. Imported only by `index.astro`. Deleted in Stage 3. |
| `src/components/ui/RelatedGuides.astro` | Cross-links on guide pages, reads `src/data/guides.ts`. |
| `src/data/guides.ts` | The one list of the 10 guide pages. |
| `src/data/pageDates.ts` | `modified` dates feed the sitemap and article meta. Bump on content change. |
| `src/styles/global.css` | Font imports, `--accent-rgb`, focus ring, `.download-btn` `.btn` `.btn-primary` `.btn-secondary` `.btn-lg`. |
| `tailwind.config.cjs` | `primary` (teal) scale, `warm` scale, font families. |
| `src/layouts/BaseLayout.astro` | Meta, favicon links, og image default, font preloads, wraps every page in `<main>`. |
| `scripts/build-icons.mjs` | Regenerates icons from the ball mark with `sharp` (a dependency of `astro`) and `magick`. |
| `public/` | `favicon.svg`, `favicon-16x16.png`, `favicon-32x32.png`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon.ico`, `site.webmanifest`, `images/og-image.jpg` (1200x630, teal ball and court lines), `llms.txt`. |
| `src/pages/404.astro`, `film-breakdown.astro`, `privacy.astro`, `hudl-alternatives.astro` | Each touched by one stage, named there. |
| `docs/DESIGN.md` (569 lines), `docs/design-system.md` (114 lines) | Rewritten in Stage 4. |

### The spec, where to read it

- `CANVAS/LEDGER.md`: settled decisions, approved copy, rejected shapes.
- `CANVAS/PRODUCTION.md`: bugs found, finish items, open owner calls.
- `CANVAS/BRIEF.md`: identity, tokens, fixture data, real strings.
- `CANVAS/COPY-r2.md`: the approved feature-list copy, verbatim.
- `CANVAS/boards/Final-Website.dc.html` (549 lines): the picked page as a
  static HTML mock with inline styles. Its media query at `max-width: 720px`
  is the phone layout; `Final-Website-Phone.dc.html` only frames it at 390px.
  **Translate it into Astro components and Tailwind or scoped CSS. Never paste
  its markup.** Section line ranges: nav 98-116, hero 118-231, features and
  track listing 233-356, Present 358-406, guides 408-420, FAQ 422-459,
  download band 461-494, footer 497-541, styles and phone rules 14-94.
- `CANVAS/final-renders/Final-Website.png`: 1280x4295 screenshot of the board.
- `CANVAS/boards/System.dc.html`: the design system board (rules, site scale,
  pattern, focus). Search it for headings; it is 395KB.
- `CANVAS/assets/footage.jpg`: the 1470x826 game frame the boards use. The
  club footage is cleared for site use.
- `BRAND/logo.svg` (the mark, `fill="currentColor"`), `BRAND/lockups/horizontal-light.svg`
  (640x158, ink letters and rust pause bars, for paper), `BRAND/icons/app.svg`
  (rounded ink square, full mark, orange playhead), `BRAND/icons/favicon.svg`
  (16px small-size cut), `BRAND/icons/favicon-16.png`, `app-32.png`,
  `app-48.png`, `app-512.png`, `BRAND/pattern.svg` (80x48 net tile,
  `#50483C` diamonds on `#1B1813`).

### Facts this plan relies on (verified)

- App `src/i18n/locales/en.json:376-377`: `"previousFrame": "Previous frame (Shift + ←)"`,
  `"nextFrame": "Next frame (Shift + →)"`. The arrows alone seek 5 s (BRIEF shortcut list).
- App `en.json:452-458`: "Import from YouTube or Vimeo", "This relies on YouTube and Vimeo and may not always work."
- The app goes online for update checks (update.electronjs.org), YouTube or
  Vimeo import, and Send Feedback (the feedback worker).
- App `src/renderer/styles/variables.css:6`: `--color-primary: #0b7972`. The
  app has **not** been rebranded yet. Stage 4 must not describe the app's
  colours as shipped while this is still teal.
- The `@fontsource/ibm-plex-mono` package is at 5.3.0 (static weights, no
  variable build). Its subsets do **not** cover `←` U+2190 or `→` U+2192
  (latin covers U+2191, U+2193, U+2212 minus and U+2000-206F, so `›` and `·`
  are fine). `⌘ ⌥ ⇧` are not in it either.
- Baseline tests: `node --experimental-strip-types --test src/utils/assets.test.ts src/utils/platform.test.ts src/data/pageDates.test.ts`
  → `tests 11`, `pass 11`, `fail 0` (run on `43b2d9d`, Node 24).

### Repo conventions to match

- `WT/CLAUDE.md`: `npm run build` is the only gate; grep `dist/` for SEO
  artefacts; every URL ends in a slash (`trailingSlash: "always"`); bump a
  page's `modified` in `src/data/pageDates.ts` when its content changes;
  `src/data/guides.ts` plus `public/llms.txt` list the guides; plain
  sentences, no em dashes, no invented numbers; conventional commits,
  squash-merged; PR screenshots go on the `pr-assets` branch, never delete it.
- Test style: `src/utils/platform.test.ts` (node:test, `assert/strict`,
  imports with the `.ts` extension, a `withUserAgent` helper that stubs
  `globalThis.window`). Model new tests on it.
- Tailwind classes in markup; component-scoped `<style>` in `.astro` files is
  fine where a board needs many literal values (HeroStage already does this).
- The site has no typecheck script and no `@astrojs/check`. `npm run build`
  does not typecheck `.tsx`; keep TypeScript changes small and obvious.

## Commands you will need

| Purpose | Command (run in `WT/`) | Expected on success |
|---|---|---|
| Install | `npm ci` | exit 0 |
| Unit tests | `node --experimental-strip-types --test src/utils/assets.test.ts src/utils/platform.test.ts src/data/pageDates.test.ts` | `fail 0`; the pass count grows by the tests each stage adds |
| Build (the gate) | `npm run build` | exit 0, `dist/` written |
| Dev server | `npm run dev` | serves http://localhost:4321/ (run it in the background; stop it when the stage is done) |
| Icons (Stage 2) | `node scripts/build-icons.mjs` | prints one line per file; needs `magick` on PATH |
| Social image (Stage 2) | `node scripts/build-og-image.mjs` | prints `public/images/og-image.jpg 1200x630` |
| Screenshots | `node scripts/.shots.mjs <stage> <before\|after> <route> [route...]` | one PNG per route and width in `SHOTS/<stage>/`, plus one JSON line of checks each |
| Contrast (Stages 2, 3) | stop the dev server, then `npm run check:contrast` | last line `N route(s): no AA failures`, exit 0 (it builds, serves `astro preview` on 4321 and walks every text node; it needs a Playwright Chromium, so run `npx playwright install chromium` once if it cannot launch) |

Shell rule: run each command as a plain program with arguments. No `bash -c`,
no `eval`. Copy with `/bin/cp -f`; `rm` is aliased to interactive here, use
`command rm`. Node 22.6 or newer for `--experimental-strip-types`.

### Screenshot recipe (used by every stage)

Every stage takes before and after shots. **You save them; the orchestrator
publishes them to the `pr-assets` branch and embeds them in the PR bodies.
Do not push to `pr-assets` yourself.**

- Folder: `/Users/kauredo/code/personal/basketball-video-analyzer/shots-050/<stage>/`
  (called `SHOTS/<stage>/` below), with `<stage>` one of `stage1`, `stage2`,
  `stage3`, `stage4`. It is outside both repos.
- File names: `<stage>-<page>-<width>-<before|after>.png`, where `<page>` is
  `home` for `/` and the route without slashes otherwise (`film-breakdown`,
  `not-a-page` for the 404), and `<width>` is `1280`, `1024`, `768` or `390`.
  Example: `SHOTS/stage3/stage3-home-390-after.png`.
- Stage 4 changes no page; it takes no shots and its folder stays empty.

Create `scripts/.shots.mjs` once, in `WT/`, and keep it out of git: append
the line `scripts/.shots.mjs` to the worktree's exclude file, whose path
`git -C WT rev-parse --git-path info/exclude` prints. It is a local tool and
never part of a commit.

```js
// Local only. Desktop at 1280 wide (a Mac browser) and an iPhone at 390 wide,
// plus any widths in EXTRA_WIDTHS (e.g. "1024,768"). Full-page screenshots,
// plus the checks each stage's Done criteria read.
import { mkdirSync } from "node:fs";
import { chromium, devices } from "playwright";

const [, , stage, phase, ...routes] = process.argv;
if (!/^stage[1-4]$/.test(stage) || !["before", "after"].includes(phase)) {
  throw new Error("usage: node scripts/.shots.mjs <stage1..stage4> <before|after> <route...>");
}
const outDir = `/Users/kauredo/code/personal/basketball-video-analyzer/shots-050/${stage}`;
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const contexts = {
  "1280": await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" }),
  "390": await browser.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2, reducedMotion: "reduce" }),
};
for (const w of (process.env.EXTRA_WIDTHS ?? "").split(",").filter(Boolean)) {
  contexts[w] = await browser.newContext({ viewport: { width: Number(w), height: 900 }, reducedMotion: "reduce" });
}
for (const route of routes.length ? routes : ["/"]) {
  for (const [width, ctx] of Object.entries(contexts)) {
    const page = await ctx.newPage();
    await page.goto("http://localhost:4321" + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500); // DownloadButton hydrates on client:idle
    const slug = route.replaceAll("/", "") || "home";
    await page.screenshot({ path: `${outDir}/${stage}-${slug}-${width}-${phase}.png`, fullPage: true });
    const text = await page.evaluate(() => document.body.innerText);
    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(stage, slug, width, phase, JSON.stringify({
      overflowX,
      macInstaller: /Download for (Mac|macOS)/.test(text),
      phoneLine: text.split("It runs on a laptop or desktop, not on a phone.").length - 1,
    }));
    await page.close();
  }
}
await browser.close();
```

`devices["iPhone 13"]` is 390x844 with an iOS Safari user agent that contains
"like Mac OS X", which is exactly the bug Stage 1 fixes. If
`chromium.launch({ channel: "chrome" })` and the fallback both fail, run
`npx playwright install chromium` once and retry. Look at every PNG with an
image viewer or the Read tool before calling a stage done, and list the
files you wrote in your stage report so the orchestrator can publish them.

## Scope

**In scope**, by stage (each stage's section repeats its own list):

- Stage 1: `src/utils/platform.ts`, `src/utils/platform.test.ts`, `src/types/github.ts`, `src/utils/fallback.ts` (export `RELEASES_URL`), `src/components/features/DownloadButton.tsx`, `src/pages/index.astro`, `src/pages/film-breakdown.astro`, `src/pages/privacy.astro`, `src/data/pageDates.ts`, `public/llms.txt`, `README.md` (line 16), `CLAUDE.md` (line 5).
- Stage 2: `tailwind.config.cjs`, `src/styles/global.css`, `package.json` and `package-lock.json` (one dependency), `src/assets/brand/*`, `src/components/ui/Mark.astro` (create), `src/components/ui/Navbar.astro`, `src/components/ui/Footer.astro`, `src/components/ui/RelatedGuides.astro`, `src/pages/404.astro`, `src/pages/index.astro` (accent classes, and the radius on the band's GitHub link at `:520-532`), `src/pages/hudl-alternatives.astro`, `src/pages/film-breakdown.astro`, `src/components/features/DownloadButton.tsx` (class names only, if needed), `scripts/build-icons.mjs`, `scripts/build-og-image.mjs` (create), `scripts/og-image.html` (create), `public/` icons, delete `public/images/icon.png`, `public/site.webmanifest`, `public/images/og-image.jpg`, `LICENSE` (fonts bullet), `README.md` (fonts sentence).
- Stage 3: `src/pages/index.astro`, `src/components/home/*` (create), `src/components/features/DownloadButton.tsx`, `src/utils/platform.ts`, `src/utils/platform.test.ts`, `src/data/guides.ts`, `src/components/ui/Navbar.astro`, `src/components/ui/Footer.astro`, `src/styles/global.css`, `tailwind.config.cjs`, `src/data/pageDates.ts`, `src/assets/footage/` (create), `public/brand/net-ink.svg` (create), `LICENSE` and `README.md` (footage clause), delete `src/components/ui/HeroStage.astro` and `src/assets/screenshots/present-mode.png`.
- Stage 4: `docs/DESIGN.md`, `docs/design-system.md`, `CLAUDE.md` (one line), `README.md` (layout bullets), `public/llms.txt` (only if a grep below finds stale text).
- Last, after Stage 4: `plans/README.md` in the **app** repo, Status cell of row 050 only.

**Out of scope** (do not touch):

- The desktop app (`app/`): its tokens, its `VideoPlayer.tsx` placeholder
  shortcut list (PRODUCTION lists it as the same arrow-key bug; it belongs to
  the app's rebrand), its locales, the "Cut" to "Discard" rename.
- Guide page copy and layout, beyond the named fact fixes and the token swap.
- The product screenshots in `src/assets/screenshots/` used by guide pages.
  They show the teal app until the app ships its rebrand and new captures are
  taken; replacing them is follow-up work.
- `src/pages/index.astro`'s `<BaseLayout title fullTitle description>` props
  and the `SoftwareApplication` JSON-LD content (except as Stage 3 says).
- `astro.config.mjs`, `vercel.json`, `src/utils/github.ts`, `src/utils/assets.ts`, `src/utils/cache.ts`.
- `CANVAS/` and `BRAND/`: read only.
- Pushing branches or opening PRs, unless the operator asked. Pushing to
  `pr-assets` yourself, ever: the orchestrator publishes the shots.

## Git workflow

- Four branches, each cut from the previous one:
  1. `fix/site-facts-phone-download` (from `origin/main`, made by the Precondition)
  2. `feat/site-rebrand-tokens` (from 1)
  3. `feat/site-rebrand-home` (from 2)
  4. `docs/site-rebrand` (from 3)
- Make the next branch only after the current stage's Done criteria hold:
  `git -C WT switch -c feat/site-rebrand-tokens` while on branch 1, and so on.
- Once all four exist, record them as a stack with the installed `gh stack`
  extension (github/gh-stack 0.1.1):
  `gh stack init fix/site-facts-phone-download feat/site-rebrand-tokens feat/site-rebrand-home docs/site-rebrand`.
  `gh stack submit` pushes and opens the PRs; run it **only** if the operator
  asked for PRs. If a stacked-prs skill is available, it drives the same tool.
- Conventional commits, one or a few per stage. Recent style from
  `git log --oneline -5`: `docs(site): say which video formats play and which get an MP4 copy (#52)`,
  `fix(site): refresh the social preview image (#48)`. Examples for this plan:
  `fix(site): correct the frame-step shortcut and what the app does online`,
  `fix(download): phones get a laptop note instead of the Mac installer`,
  `feat(site): rust and orange tokens, the new mark, icons and social image`,
  `feat(site): rebuild the homepage from the rebrand board`,
  `docs(site): design docs for the rust and orange identity`.
- Stage files by name. Never mention AI tooling in commits; no AI co-author lines.

## Steps

### Stage 1 · Fix the shortcut and FAQ facts, and stop offering the Mac installer to phones

Stays on the current teal design. Ships alone.

#### Scope

In: `src/utils/platform.ts`, `src/utils/platform.test.ts`, `src/types/github.ts`,
`src/components/features/DownloadButton.tsx`, `src/pages/index.astro`,
`src/pages/film-breakdown.astro`, `src/pages/privacy.astro`,
`src/data/pageDates.ts`, `public/llms.txt`, `src/utils/fallback.ts`,
`README.md` line 16, `CLAUDE.md` line 5. Out: everything visual.

#### Current state

`src/utils/platform.ts:3-27`:

```ts
export function detectPlatform(): Platform {
  if (typeof window === "undefined") {
    return "unknown"; // Server-side rendering
  }
  const userAgent = window.navigator.userAgent.toLowerCase();
  const platform = window.navigator.platform.toLowerCase();
  // macOS detection
  if (platform.includes("mac") || userAgent.includes("mac os")) {
    return "macos";
  }
  // Windows detection
  if (platform.includes("win") || userAgent.includes("windows")) { return "windows"; }
  // Linux detection
  if (platform.includes("linux") || userAgent.includes("linux")) { return "linux"; }
  return "unknown";
}
```

An iPhone UA (`... (iPhone; CPU iPhone OS 18_1 like Mac OS X) ...`) contains
"mac os", so it returns `"macos"` and gets the DMG. iPadOS 13+ Safari sends a
desktop Mac UA. An Android UA (`... (Linux; Android 14; Pixel 8) ...`) returns
`"linux"` and gets the `.deb`.

`src/types/github.ts:39`: `export type Platform = "windows" | "macos" | "linux" | "unknown";`

`DownloadButton.tsx:26-35` sets `userPlatform` from `detectPlatform()` in an
effect; `:97-113` renders a non-link `btn btn-secondary` "Download Available"
box when `getRecommendedDownload` returns null; `:117-150` renders the real
button with `Download for {getDownloadLabel(userPlatform)}`.

`src/pages/index.astro`:
- `:154` hero `<DownloadButton release={release} client:idle />`, then `:155-158`
  `<a href="#download" ...>Windows, macOS, and Linux</a> &middot; Free &amp; open source`.
- `:209` `Z marks the start, M marks the end, Space plays. Arrow keys step one frame.`
- `:97` FAQ upload answer: `... to check for updates, to import a YouTube video when you paste a link, and to send feedback when you write some.`
- `:101` FAQ offline answer: `Yes, apart from YouTube import and update checks. Cutting, tagging, drawing and exporting all run on your machine.`
- `:519` band `<DownloadButton release={release} client:idle />`; `:535-537`
  `<p class="text-sm text-warm-700">Windows, macOS, and Linux &middot; {release.version}</p>`.

`src/pages/film-breakdown.astro:101`:
`<li class="flex gap-3"><kbd ...>&larr; &rarr;</kbd> step frame by frame to trim the edges</li>`

`src/pages/privacy.astro:47`: `It connects to the internet only when it checks for an update, when you import a YouTube video, and when`

`public/llms.txt:5`: `... works offline (YouTube import and update checks need a connection), and costs nothing.`
`public/llms.txt:19`: `- **YouTube Import**: Pull game footage in from a YouTube URL`

`src/data/pageDates.ts:5,6,16`: `'/'` modified `2026-11-26`, `'/film-breakdown/'` `2026-11-16`, `'/privacy/'` `2026-11-16`.

#### Target

- Phones and tablets (iPhone, iPad including iPadOS desktop mode, Android;
  owner decision: Android is treated like iPhone, no `.deb`) are detected as
  a new platform `"mobile"`. They never get an installer
  button. They get the sentence "It runs on a laptop or desktop, not on a
  phone." and links to each platform's download on the releases page
  (`https://github.com/kauredo/basketball-video-analyzer/releases/latest`).
- The sentence appears **once** on the homepage (the ledger's round 2 judge
  flagged it appearing twice): the hero says it; the download band shows the
  links instead.
- The four wrong facts read correctly everywhere they appear.

#### Steps

##### Step 1.0: Before screenshots

Start `npm run dev`. Run
`node scripts/.shots.mjs stage1 before / /film-breakdown/`.

**Verify**: the line `stage1 home 390 before` prints `"macInstaller":true`
(that is the bug). `SHOTS/stage1/` holds `stage1-home-1280-before.png`,
`stage1-home-390-before.png`, `stage1-film-breakdown-1280-before.png`,
`stage1-film-breakdown-390-before.png`.

##### Step 1.1: Tests first for phone detection

In `src/utils/platform.test.ts`, add tests for a new pure function
`platformFromNavigator(nav: { userAgent: string; platform?: string; maxTouchPoints?: number }): Platform`
(import it with the others from `"./platform.ts"`). One `test()` per row:

| userAgent | platform | maxTouchPoints | Expected |
|---|---|---|---|
| `Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1` | `iPhone` | 5 | `mobile` |
| `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15` (iPad in desktop mode) | `MacIntel` | 5 | `mobile` |
| `Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36` | `Linux armv81` | 5 | `mobile` |
| the same Mac UA as row 2 | `MacIntel` | 0 | `macos` |
| `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36` | `Win32` | 0 | `windows` |
| `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36` | `Linux x86_64` | 0 | `linux` |

Plus two more `test()`s: `getRecommendedDownload(both, "mobile")` returns
`null` (reuse the file's `both` fixture), and `detectPlatform()` under
`withUserAgent(<the iPhone UA>, ...)` returns `"mobile"` (import
`detectPlatform` too). That is 8 new tests.

**Verify**: the test command → the new tests **fail** (the function does not exist yet). Existing tests still pass.

##### Step 1.2: Implement detection

- `src/types/github.ts:39` → `export type Platform = "windows" | "macos" | "linux" | "mobile" | "unknown";`
- In `src/utils/platform.ts`, replace `detectPlatform` with:

```ts
export interface NavigatorLike {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
}

export function platformFromNavigator(nav: NavigatorLike): Platform {
  const userAgent = nav.userAgent.toLowerCase();
  const platform = (nav.platform ?? "").toLowerCase();

  // Phones and tablets first: iOS user agents say "like Mac OS X" and Android
  // ones say "Linux", so the desktop checks below would offer them a DMG or a
  // .deb they cannot run.
  if (/iphone|ipad|ipod|android/.test(userAgent)) return "mobile";
  // iPadOS 13+ Safari asks for the desktop site and reports a Mac. Macs have
  // no touch screen, so touch points give the iPad away.
  if (platform === "macintel" && (nav.maxTouchPoints ?? 0) > 1) return "mobile";

  if (platform.includes("mac") || userAgent.includes("mac os")) return "macos";
  if (platform.includes("win") || userAgent.includes("windows")) return "windows";
  if (platform.includes("linux") || userAgent.includes("linux")) return "linux";
  return "unknown";
}

export function detectPlatform(): Platform {
  if (typeof window === "undefined") return "unknown"; // Server-side rendering
  return platformFromNavigator(window.navigator);
}
```

`getRecommendedDownload` needs no change: it filters assets by
`asset.platform === userPlatform`, so `"mobile"` matches nothing and returns `null`.

**Verify**: the test command → `fail 0`, pass count 11 + the new tests.

##### Step 1.3: The phone branch in `DownloadButton`

In `src/utils/fallback.ts`, change `const RELEASES_URL` to `export const RELEASES_URL`
(same value) and import it in `DownloadButton.tsx` from `@/utils/fallback`; do
not declare the URL a second time.

Add a module-level helper and make the two existing handlers
(`handleDownload`, `handleIntelDownload`) call it instead of their inline
`gtag` blocks, so every download link reports the same event:

```ts
function trackDownload(platform: string, version: string, fileType?: string) {
  if (typeof window !== "undefined" && "gtag" in window) {
    (window as any).gtag("event", "download", {
      event_category: "engagement",
      event_label: `${platform}-${version}`,
      platform,
      version,
      file_type: fileType,
    });
  }
}
```

(`handleIntelDownload` passes `"macos-x64"` as the platform, as its label does today.)

Add a prop `phone?: "full" | "note" | "none"` (default `"full"`). Directly
**before** `if (!recommendedDownload) {` (after the hooks), add:

```tsx
if (userPlatform === "mobile") {
  if (phone === "none") return null;
  const link = "underline underline-offset-2 decoration-warm-400 hover:decoration-warm-900";
  return (
    <span className={`inline-flex flex-col items-start gap-2 ${className}`}>
      <span className="text-warm-900">It runs on a laptop or desktop, not on a phone.</span>
      {phone === "full" && (
        <span className="text-sm text-warm-700">
          <a href={RELEASES_URL} className={link} onClick={() => trackDownload("windows", release.version, "release-page")}>Windows</a>,{" "}
          <a href={RELEASES_URL} className={link} onClick={() => trackDownload("macos", release.version, "release-page")}>macOS</a>, and{" "}
          <a href={RELEASES_URL} className={link} onClick={() => trackDownload("linux", release.version, "release-page")}>Linux</a>
        </span>
      )}
    </span>
  );
}
```

Guide pages keep the default `"full"` (sentence plus links). On the homepage:

- Hero (`index.astro:154`): `<DownloadButton release={release} client:idle phone="note" />`.
  The static line under it already links "Windows, macOS, and Linux" to `#download`.
- Band (`index.astro:519`): `<DownloadButton release={release} client:idle phone="none" />`,
  and turn the band footnote (`:535-537`) into links so phones and desktops both
  get them (this is also the ledger's approved R1-w8, "'Windows, macOS, and
  Linux' under Download become links"). Import `RELEASES_URL` from
  `@/utils/fallback` in the frontmatter (`fallbackReleaseData` already comes
  from there):

```astro
<p class="text-sm text-warm-700">
  <a href={RELEASES_URL} class="underline underline-offset-2 decoration-warm-400 hover:decoration-warm-900">Windows</a>,
  <a href={RELEASES_URL} class="underline underline-offset-2 decoration-warm-400 hover:decoration-warm-900">macOS</a>, and
  <a href={RELEASES_URL} class="underline underline-offset-2 decoration-warm-400 hover:decoration-warm-900">Linux</a>
  &middot; {release.version}
</p>
```

**Verify**: `grep -rn "releases/latest" src | grep -v fallback.ts` → no output
(the URL is declared once).

**Verify**: `npm run build` → exit 0. `grep -c "It runs on a laptop or desktop, not on a phone." dist/_astro/*.js | grep -v ':0'` → one bundle file matches (the island's JS).

##### Step 1.4: The copy facts

1. `index.astro:209` → `Z marks the start, M marks the end, Space plays. Arrow keys skip five seconds; Shift and an arrow steps one frame.`
   (This exact sentence is the System board's site-scale body sample.)
2. `index.astro:97` → `No. Videos, clips and projects stay in folders on your own computer. The app goes online only to check for updates, to import a YouTube or Vimeo video when you paste a link, and to send feedback when you write some.`
3. `index.astro:101` → `Yes, apart from YouTube or Vimeo import, update checks and sending feedback. Cutting, tagging, drawing and exporting all run on your machine.`
4. `film-breakdown.astro:101`: change only the `<kbd>` content from `&larr; &rarr;` to `Shift + &larr; &rarr;`. The rest of the line stays.
5. `privacy.astro:47`: `when you import a YouTube video` → `when you import a YouTube or Vimeo video`.
6. `public/llms.txt:5`: `(YouTube import and update checks need a connection)` → `(YouTube or Vimeo import, update checks and sending feedback need a connection)`.
7. `public/llms.txt:19` → `- **YouTube and Vimeo Import**: Pull game footage in from a YouTube or Vimeo link`
8. `src/data/pageDates.ts`: set `modified` of `'/'`, `'/film-breakdown/'` and `'/privacy/'` to the date you make the change (`YYYY-MM-DD`, not before `2026-11-28`).
9. `README.md:16` and `CLAUDE.md:5`: the test command lists `src/utils/platform.test.ts` too. README's "Two small test files cover the release-asset parser and the page-date table" becomes "Three small test files cover the release-asset parser, platform detection and the page-date table".

**Verify**:
- `grep -rn "Arrow keys step one frame\|import a YouTube video\|YouTube import" src public` → no output.
- `grep -n "Shift + &larr; &rarr;" src/pages/film-breakdown.astro` → one line.
- `npm run build` → exit 0; `grep -o "apart from YouTube or Vimeo import, update checks and sending feedback" dist/index.html | wc -l` → `2` (the visible FAQ and the FAQPage JSON-LD).
- the test command → `fail 0`; `node --experimental-strip-types --test src/data/pageDates.test.ts` → `fail 0`.

##### Step 1.5: After screenshots

`node scripts/.shots.mjs stage1 after / /film-breakdown/`

**Verify** the printed lines: `stage1 home 390 after` → `"macInstaller":false,"phoneLine":1`;
`stage1 film-breakdown 390 after` → `"macInstaller":false,"phoneLine":1`;
`stage1 home 1280 after` → `"macInstaller":true,"phoneLine":0`; `"overflowX":false` everywhere.
`SHOTS/stage1/` now holds four `-before.png` and four `-after.png` files.
Open the iPhone PNGs: the hero shows the sentence and no button; the band shows no button and the three footnote links.

#### Tests

New in `src/utils/platform.test.ts`: the six detection rows, the `"mobile"`
recommendation returning null, and `detectPlatform` under an iPhone UA. Total
11 + at least 8.

#### Done criteria (Stage 1)

- [ ] Test command: `fail 0`, at least 19 tests
- [ ] `npm run build` exits 0
- [ ] The greps in Step 1.4 give the stated output
- [ ] Shots in Step 1.5 print the stated checks
- [ ] `git -C WT status --short` lists only Stage 1's in-scope files (and no `scripts/.shots.mjs`)

#### STOP conditions (Stage 1)

- Any excerpt above does not match the file.
- A guide page renders two copies of the phone sentence on an iPhone (a page using `DownloadButton` twice that this plan does not name).
- Making the iPhone case pass requires changing `getRecommendedDownload` or `assets.ts`.

#### Do not decide (Stage 1)

- The CTA copy around the phone note on guide pages ("Free and open source, on Windows, macOS and Linux...") stays as written.
- Whether a phone visitor should be offered "email me the link". Not in the spec.

### Stage 2 · Swap teal for the rust and orange identity: tokens, mark, icons, social image, Plex Mono

The current layout stays; only the identity changes. Ships alone.

#### Scope

In: `tailwind.config.cjs`, `src/styles/global.css`, `package.json`,
`package-lock.json`, `src/assets/brand/*`, `src/components/ui/Mark.astro`
(create), `src/components/ui/Navbar.astro`, `src/components/ui/Footer.astro`,
`src/components/ui/RelatedGuides.astro`, `src/pages/404.astro`,
`src/pages/index.astro` (accent classes, and the radius on the band's GitHub
link at `:520-532`), `src/pages/hudl-alternatives.astro:48`,
`src/pages/film-breakdown.astro:98-101` (kbd radius only),
`scripts/build-icons.mjs`, `scripts/build-og-image.mjs` (create),
`scripts/og-image.html` (create), the icon files in `public/`, delete
`public/images/icon.png` (the old black ball; nothing references it),
`public/site.webmanifest`, `public/images/og-image.jpg`, `LICENSE` (fonts
bullet), `README.md` (fonts sentence). Out: layout, copy, the homepage
structure (Stage 3).

#### Current state

`tailwind.config.cjs:11-22` (teal scale) and `:58` (`mono: ["JetBrains Mono", "SF Mono", "Consolas", "monospace"]`; JetBrains Mono is never loaded, so mono text falls back to a system face):

```js
primary: {
  50: "#F0F9F9", 100: "#DDF3F2", 200: "#BAE8E5", 300: "#8BDAD5", 400: "#2FC6BC",
  500: "#0B7972", 600: "#075450", 700: "#064742", 800: "#043935", 900: "#032B28",
},
```

`src/styles/global.css:1-2` imports the two variable fonts; `:8-14`
`--accent-rgb: 11, 121, 114;` (nothing reads `--accent-rgb`; it is dead, so
update it and mention it in the PR rather than deleting it); `:30-33` focus
ring `outline: 2px solid theme("colors.primary.500"); outline-offset: 2px;`;
`:48-53` `.download-btn` is `bg-primary-500 text-white rounded-lg ... hover:bg-primary-600 hover:-translate-y-0.5`;
`:59-63` `.btn` has `rounded-lg`; `:65-67` `.btn-primary` (used nowhere in
`src/`); `:69-72` `.btn-secondary` `bg-white ...`; `:74-76` `.btn-lg`.

Every `primary-` class in `src/` (from `grep -rn 'primary-' src`):

| Where | Class | Replace with |
|---|---|---|
| `global.css:50,52` `.download-btn` | `bg-primary-500 text-white rounded-lg ... hover:bg-primary-600 hover:-translate-y-0.5` | `bg-warm-900 text-warm-50 hover:bg-warm-800` with `transition-colors duration-[120ms]`, no radius, no translate. The board's CTA is ink: the accent is not spent on buttons (BRIEF: "Paper and ink carry the name. Orange marks pause or playback.") |
| `global.css:66` `.btn-primary` | `bg-primary-500 text-white hover:bg-primary-600` | same ink as `.download-btn` (unused class; say so in the PR) |
| `Navbar.astro:9` logo link | `hover:text-primary-600` | remove the hover colour (the lockup is an image) |
| `Navbar.astro:51-53` Download | `border border-primary-500 text-primary-600 rounded-lg hover:bg-primary-500 hover:text-white` | `bg-warm-900 text-warm-50 hover:bg-warm-800 font-display font-medium` (board nav, line 109), no radius |
| `Footer.astro:21,26` | `hover:text-primary-600` | `hover:text-warm-900` |
| `RelatedGuides.astro:27` | `hover:text-primary-600` | `hover:text-warm-900` |
| `RelatedGuides.astro:29` arrow | `text-primary-500` | `text-warm-700` |
| `hudl-alternatives.astro:48` inline link | `text-primary-600 hover:underline` | `text-warm-900 underline decoration-warm-400 underline-offset-[3px] hover:decoration-warm-900` (the board's `.plat` link) |
| `404.astro:25` button | `bg-primary-500 text-white ... rounded-lg hover:bg-primary-600` | ink as above, no radius |
| `404.astro:36` link | `text-primary-500 hover:text-primary-600` | the `.plat` link classes above |
| `index.astro:203,215,227` feature icons | `text-primary-500` | `text-warm-700` (decorative icons do not get the accent) |
| `index.astro:443` guide titles | `group-hover:text-primary-600` | `group-hover:underline underline-offset-[3px]` |
| `HeroStage.astro:74` playhead fill | `bg-primary-500` | keep: it marks playback, the accent's one job, and turns rust automatically |

Radii above 1px today: `global.css` `.download-btn`/`.btn` `rounded-lg`,
`Navbar.astro:52` `rounded-lg`, `404.astro:9` `rounded-full` (icon disc) and
`:25` `rounded-lg`, `film-breakdown.astro:98-101` `rounded` on four `<kbd>`,
`HeroStage.astro` `rounded-full` (the ball, a circle, allowed; the file goes in Stage 3).

`Navbar.astro:10-21`: an inline 64x64 ball SVG plus
`<span class="font-display font-semibold ... hidden min-[420px]:inline">Basketball Video Analyzer</span>`
in a 56px (`h-14`) bar; `body { padding-top: 3.5rem; }` at `:78-82`.

`404.astro:8-16`: a `rounded-full bg-warm-100` disc holding a basketball icon.

`scripts/build-icons.mjs:22-27`: `ACCENT = "#0B7972"`, `ACCENT_HI = "#3ED0C2"`,
reads `src/assets/brand/mark.svg` (the ball) and `mark-small.svg` (its 16px cut).

`public/site.webmanifest:8`: `"theme_color": "#0B7972",`

`src/layouts/BaseLayout.astro:24` og default `/images/og-image.jpg`; `:69-74` favicon links (keep them; the file names do not change).

`LICENSE:63-65`: "Fonts. The site uses DM Sans and Space Grotesk through the @fontsource-variable npm packages. Both fonts are licensed under the SIL Open Font License 1.1, which stays with them. Their licence texts ship in" ...
`README.md:39`: "The fonts (DM Sans, Space Grotesk) keep their SIL Open Font License".

#### Target

- `primary` means the accent: `400` orange `#FF964F` (on ink, ink text on
  it, never white), `500` rust `#AD430D` (on paper, white on it 5.86:1), `600`
  `#8E360A` (rust pressed/hover, the app's light-theme accent hover). The other
  steps are deleted; nothing uses them.
- After this stage the accent appears only in: the lockup's pause bars, the
  favicon's playhead, and the HeroStage playhead fill. Buttons are ink.
- Focus ring follows the System board ("2 px solid outline in the text
  colour, 2 px offset"): ink `#1B1813` on paper. Inside an ink band it turns
  paper (rule added now, used from Stage 3). The board's mock writes
  `outline: 2px solid currentColor`, which would draw a paper ring around the
  ink Download button on a paper page, invisible; the ground's text colour is
  the rule's intent.
- IBM Plex Mono is self-hosted and is the `font-mono` family.
- The ball mark is gone from the site and the icons. The nav shows the mark
  plus the single-line name "Basketball Video Analyzer" in Space Grotesk,
  not the two-line lockup: PRODUCTION.md line 35 says the lockup's "Video
  Analyzer" line blurs below about 200px wide, and a 56px nav or a phone is
  always below that. The lockup is used only where it is at least 200px wide
  (the Stage 3 footer, the social image).
- `favicon.svg` is the full mark, because an SVG favicon is drawn at any size
  (bookmark tiles included). The 16px reduced cut is only ever a 16px PNG; the
  old `build-icons.mjs` header records the bug of baking the small cut into the SVG.
- `public/images/og-image.jpg` is a new 1200x630 built from the identity by a committed script.
- No teal hex or teal rgb triple remains in `src/`, `public/`, `scripts/`, `tailwind.config.cjs`.

#### Steps

##### Step 2.0: Branch and before screenshots

`git -C WT switch -c feat/site-rebrand-tokens` (from Stage 1's branch).
Dev server running. `node scripts/.shots.mjs stage2 before / /film-breakdown/ /hudl-alternatives/ /not-a-page/`
(the last one renders the 404 page in dev).

**Verify**: `ls SHOTS/stage2` → 8 files named `stage2-<page>-<1280|390>-before.png`.

##### Step 2.1: Bring in the brand files

```
/bin/cp -f BRAND/logo.svg WT/src/assets/brand/mark.svg
/bin/cp -f BRAND/lockups/horizontal-light.svg WT/src/assets/brand/lockup-paper.svg
/bin/cp -f BRAND/icons/app.svg WT/src/assets/brand/app-icon.svg
/bin/cp -f BRAND/icons/favicon-16.png WT/src/assets/brand/favicon-16.png
/bin/cp -f BRAND/icons/app-32.png WT/src/assets/brand/app-32.png
/bin/cp -f BRAND/icons/app-48.png WT/src/assets/brand/app-48.png
/bin/cp -f BRAND/icons/app-512.png WT/src/assets/brand/app-512.png
git -C WT rm src/assets/brand/mark-small.svg
```

(Write the full absolute paths; `BRAND` and `WT` are shorthand.) Create
`src/components/ui/Mark.astro`, the mark as inline SVG that takes the text colour:

```astro
---
// The brand mark: a backboard that is also a video screen, its playhead on
// the track, the net below. Takes the text colour. Source: brand-package/logo.svg.
interface Props { class?: string }
const { class: className = '' } = Astro.props;
---
<svg viewBox="0 0 100 100" class={className} aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="<the d attribute from src/assets/brand/mark.svg, copied exactly>"/></svg>
```

**Verify**: `grep -c "M14,13h72" src/components/ui/Mark.astro src/assets/brand/mark.svg` → `1` for each. `ls src/assets/brand` → the 7 files above, no `mark-small.svg`.

##### Step 2.2: Tokens, focus, buttons, Plex Mono

1. `npm install @fontsource/ibm-plex-mono` (adds `^5.3.0`).
2. `tailwind.config.cjs`: replace the `primary` block and its comment with:

```js
// The one accent, and it has one job: pause and playback, the clip being cut.
// Rust on paper, orange on ink, never swapped (brand guide). Buttons are ink,
// not accent. 600 is rust's pressed face, the same hex as the app's
// light-theme accent hover.
primary: {
  400: "#FF964F", // orange: the accent on ink. Ink text on it, never white. 8.2:1 on ink.
  500: "#AD430D", // rust: the accent on paper. White on it 5.86:1; on paper 5.25:1.
  600: "#8E360A", // rust, pressed and hover.
},
```

   and `mono: ["IBM Plex Mono", "ui-monospace", "SF Mono", "Consolas", "monospace"],`.
3. `src/styles/global.css`:
   - add `@import "@fontsource/ibm-plex-mono/400.css";` and `@import "@fontsource/ibm-plex-mono/500.css";` under the two existing imports;
   - `--accent-rgb: 173, 67, 13;` and rewrite its comment: the accent's rgb triple (rust); literal in this file, the Tailwind scale and the app's `--color-primary`; nothing reads it today;
   - focus: `outline: 2px solid theme("colors.warm.900"); outline-offset: 2px;` and update the comment (System board rule: the text colour, ink on paper). Add after it:
     ```css
     /* On an ink band the text is paper, so the ring is paper. */
     .ground-ink :focus-visible { outline-color: theme("colors.warm.50"); }
     ```
   - `.download-btn`: `@apply inline-flex items-center justify-center gap-3 px-[1.125rem] py-[0.875rem] font-semibold bg-warm-900 text-warm-50 transition-colors duration-[120ms] hover:bg-warm-800;` and delete the empty `.download-btn:hover {}` rule;
   - `.btn`: drop `rounded-lg` and `transition-all duration-200`, use `transition-colors duration-[120ms]`;
   - `.btn-primary`: `@apply btn bg-warm-900 text-warm-50 hover:bg-warm-800;`
   - `.btn-secondary`: `@apply btn bg-warm-50 text-warm-900 border border-warm-400 hover:border-warm-900 hover:bg-warm-100;`
   - `.btn-lg`: `@apply text-[1.0625rem];` (padding now lives on `.download-btn`); delete the `@media (max-width: 640px)` `.btn-lg` rule;
   - the reduced-motion block: keep `transition: none`; delete the `transform: none` rule (nothing translates any more).
4. `film-breakdown.astro:98-101`: remove `rounded` from the four `<kbd>` class lists.
   `index.astro:520-532` (the band's "View on GitHub" link, classes at `:524-526`): remove `rounded-lg`
   and `transition-all`, keep the border.

**Verify**: `npm run build` → exit 0. `grep -l "IBM Plex Mono" dist/_astro/*.css` → at least one file.

##### Step 2.3: The mark and name in the nav, the accent classes

- `Navbar.astro:9-22`: replace the ball SVG with the mark and keep the name
  as one line of text (PRODUCTION.md:35, below about 200px the mark plus a
  single-line name, never the two-line lockup):

```astro
---
import { guides } from '@/data/guides';
import Mark from '@/components/ui/Mark.astro';
---
...
<a href="/" aria-label="Basketball Video Analyzer, home" class="flex items-center gap-2 text-warm-900 shrink-0">
  <Mark class="w-7 h-7 shrink-0" />
  <span class="font-display font-bold text-base sm:text-lg whitespace-nowrap hidden min-[420px]:inline">Basketball Video Analyzer</span>
</a>
```

  The bar stays `h-14`. Below 420px the name stays hidden as it is today,
  because this stage's phone bar still carries the Download button and the
  name would not fit beside it; the System board allows the mark alone. Stage
  3 removes Download from the phone bar and shows the name at every width.
- Apply every replacement in the `primary-` table above (Navbar Download,
  Footer, RelatedGuides, hudl-alternatives, index icons and guide titles).

**Verify**: `npm run build` → exit 0. `grep -rn 'primary-' src` → only `HeroStage.astro:74` (`bg-primary-500`). `grep -rn 'viewBox="0 0 64 64"' src` → no output (the ball is gone). `grep -n "lockup" src/components/ui/Navbar.astro` → no output.

##### Step 2.4: The 404

Replace `404.astro:8-16` (disc and ball) with `<Mark class="w-20 h-20 mx-auto mb-8 text-warm-900" />`
(import `Mark from '@/components/ui/Mark.astro'`). The button (`:23-28`) and
the link (`:32-37`) take the replacements from the table.

**Verify**: `grep -n "rounded" src/pages/404.astro` → no output.
`grep -rnE '\brounded(-(sm|md|lg|xl|2xl|3xl|full))?\b' src --include='*.astro' --include='*.tsx' --include='*.css'`
→ only `HeroStage.astro` (the ball is a circle; the file goes in Stage 3).

##### Step 2.5: Icons

Rewrite `scripts/build-icons.mjs` (keep the shebang; it stays a manual script, not part of the build):

```js
#!/usr/bin/env node
// Regenerates the site's icons from the brand package copies in
// src/assets/brand/. Where the package ships a hand-made PNG at the exact size
// (16, 32, 48, 512) it is copied as is. 180 and 192 have no export, so sharp
// renders them from app-icon.svg. The 16 px PNG is the small-size cut (one
// opening, no net diamonds) and is used at 16 px only. favicon.svg gets the
// full mark: a browser draws an SVG favicon at any size, bookmark tiles
// included, and the old ball script shipped a missing seam by baking its
// small cut into the SVG.
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";

const brand = "src/assets/brand";
const appIcon = readFileSync(`${brand}/app-icon.svg`, "utf8");
// iOS masks home-screen icons itself and paints transparent corners black,
// so the apple-touch icon is a full-bleed ink square.
const fullBleed = Buffer.from(appIcon.replace(' rx="20"', ""));

const copies = [
  [`${brand}/app-icon.svg`, "public/favicon.svg"],
  [`${brand}/favicon-16.png`, "public/favicon-16x16.png"],
  [`${brand}/app-32.png`, "public/favicon-32x32.png"],
  [`${brand}/app-512.png`, "public/favicon.png"],
  [`${brand}/app-512.png`, "public/icon-512.png"],
];
for (const [from, to] of copies) {
  copyFileSync(from, to);
  console.log(`  ${to}  copied from ${from}`);
}

await sharp(fullBleed, { density: 384 }).resize(180, 180).png().toFile("public/apple-touch-icon.png");
console.log("  public/apple-touch-icon.png  180px  full-bleed");
await sharp(Buffer.from(appIcon), { density: 384 }).resize(192, 192).png().toFile("public/icon-192.png");
console.log("  public/icon-192.png  192px");

execFileSync("magick", [`${brand}/favicon-16.png`, `${brand}/app-32.png`, `${brand}/app-48.png`, "public/icon.ico"]);
console.log("  public/icon.ico  16 (small cut), 32, 48");
```

Run `node scripts/build-icons.mjs`. Then delete the old ball raster:
`grep -rn "images/icon.png" src public scripts astro.config.mjs` must print
nothing (checked at `43b2d9d`: no references), then `git -C WT rm public/images/icon.png`.
Then `public/site.webmanifest:8` →
`"theme_color": "#F6F2EA",` (paper, the page ground, so the browser chrome
matches the page and no accent is spent on it).

**Verify**: `file public/favicon-16x16.png public/favicon-32x32.png public/apple-touch-icon.png public/icon-192.png public/icon-512.png public/favicon.png`
→ `16 x 16`, `32 x 32`, `180 x 180`, `192 x 192`, `512 x 512`, `512 x 512`. `magick identify public/icon.ico` → three frames 16x16, 32x32, 48x48.
`grep -c "M14,13h72" public/favicon.svg` → `1` and `grep -c "FF964F" public/favicon.svg` → `1` (the full mark with its orange playhead). Look at `public/apple-touch-icon.png`: ink square, paper mark, orange playhead, no transparent corners.

##### Step 2.6: The social image

Create `scripts/og-image.html`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  @font-face { font-family: "IBM Plex Mono"; font-weight: 400;
    src: url("../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2") format("woff2"); }
  html, body { margin: 0; }
  body { width: 1200px; height: 630px; background: #F6F2EA; color: #1B1813; position: relative; overflow: hidden; }
  /* The lockup carries the name; 200px tall is 810px wide. Its file has its own clear space. */
  .lockup { position: absolute; left: 60px; top: 120px; height: 200px; }
  /* The brand's playhead-on-track device: a 4px ink bar, a round rust playhead. */
  .track { position: absolute; left: 72px; right: 72px; top: 420px; height: 4px; background: #1B1813; }
  .playhead { position: absolute; top: 412px; left: 712px; width: 20px; height: 20px; border-radius: 50%; background: #AD430D; }
  .url { position: absolute; left: 72px; bottom: 72px; font: 400 26px/1 "IBM Plex Mono", monospace; color: #5C5648; }
</style>
</head>
<body>
  <img class="lockup" src="../src/assets/brand/lockup-paper.svg" alt="">
  <div class="track"></div><div class="playhead"></div>
  <div class="url">basketballvideoanalyzer.com</div>
</body>
</html>
```

Create `scripts/build-og-image.mjs`:

```js
#!/usr/bin/env node
// Renders scripts/og-image.html at 1200x630 in Chrome and writes the social
// preview. Uses the playwright devDependency; falls back to its own Chromium.
import { chromium } from "playwright";
import sharp from "sharp";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve("scripts/og-image.html")).href);
await page.evaluate(() => document.fonts.ready);
// Fail rather than ship a fallback face in the image.
const plexLoaded = await page.evaluate(() => document.fonts.check('26px "IBM Plex Mono"'));
if (!plexLoaded) throw new Error("IBM Plex Mono did not load; check the @font-face path in og-image.html");
const png = await page.screenshot({ type: "png" });
await browser.close();
await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile("public/images/og-image.jpg");
console.log("public/images/og-image.jpg 1200x630");
```

Run `node scripts/build-og-image.mjs`.

**Verify**: `file public/images/og-image.jpg` → `1200x630`. Open it: paper
ground, the full lockup (mark, "Basketball" with rust pause bars, "Video
Analyzer"), the ink track with the rust playhead, the URL in grey mono. No
teal, no court lines (court line-work is an anti-reference). File under 150 KB
(`ls -l`). After `npm run build`: `grep -o 'og:image" content="[^"]*"' dist/index.html` →
`og:image" content="https://basketballvideoanalyzer.com/images/og-image.jpg"`.

##### Step 2.7: Licence and README fonts

- `LICENSE:63-65`: "The site uses DM Sans and Space Grotesk through the
  @fontsource-variable npm packages" becomes "The site uses DM Sans and Space
  Grotesk through the @fontsource-variable npm packages, and IBM Plex Mono
  through the @fontsource npm package. All three are licensed under the SIL
  Open Font License 1.1" (and "Both fonts" becomes "All three"). Keep the rest
  of the bullet.
- `README.md:39`: "The fonts (DM Sans, Space Grotesk)" → "The fonts (DM Sans, Space Grotesk, IBM Plex Mono)".

**Verify**: `grep -c "IBM Plex Mono" LICENSE README.md` → `1` each.

##### Step 2.8: Grep proof, build, after screenshots

**Verify**:
- `grep -rniE '0B7972|075450|3ED0C2|2FC6BC|064742|043935|032B28|F0F9F9|DDF3F2|BAE8E5|8BDAD5|11, ?121, ?114' src public scripts tailwind.config.cjs` → no output.
- `grep -rnE 'primary-(50|100|200|300|700|800|900)\b' src` → no output.
- `npm run build` → exit 0; test command → `fail 0`.
- `node scripts/.shots.mjs stage2 after / /film-breakdown/ /hudl-alternatives/ /not-a-page/`
  → `"overflowX":false` on all 8; `SHOTS/stage2` now holds 8 `-before.png`
  and 8 `-after.png` files. Compare with the before shots: same layout,
  ink buttons with square corners, the mark and one-line name in the nav, the 404 shows the
  new mark, no teal anywhere, the `<kbd>` keys and the HeroStage clock in Plex Mono.

#### Tests

No new unit tests (no logic changed). The test command stays at Stage 1's count.

#### Done criteria (Stage 2)

- [ ] All verifications in Steps 2.1 to 2.8 hold
- [ ] Dev server stopped, then `npm run check:contrast` → exit 0, last line `N route(s): no AA failures`. Save its full output to `SHOTS/stage2/contrast.txt` (Stage 4 quotes it)
- [ ] `git -C WT status --short` lists only Stage 2's in-scope files
- [ ] The PR description names: the ink CTA (from the board), the focus ring in the text colour (System board), the nav's mark plus one-line name (PRODUCTION.md:35), `--accent-rgb` being unused, `.btn-primary` being unused, that the guide-page screenshots still show the teal app until the app ships its rebrand, and, as an **owner call**, the social image's layout (lockup, track device and URL, no tagline, because no approved line exists for it)

#### STOP conditions (Stage 2)

- `magick` is not on PATH, or `sharp` does not import from `WT/node_modules` (`node -e "import('sharp')"` fails). Report; do not hand-make icons.
- At 420px and wider the nav name wraps to two lines or pushes the Download button off the bar.
- `npm run check:contrast` reports a failure on a page this stage did not otherwise change. Report it with the output; do not restyle guide pages to clear it.
- A `primary-` usage exists that the table does not list.
- `npm install` changes any dependency other than adding `@fontsource/ibm-plex-mono`.

#### Do not decide (Stage 2)

- Whether the social image should carry a tagline. Build it without one and list its layout as an owner call in the PR body.

### Stage 3 · Rebuild the homepage from the Final-Website board

#### Scope

In: `src/pages/index.astro`; create `src/components/home/HeroWorkspace.astro`,
`src/components/home/FeatureTracks.astro`, `src/components/home/PresentBand.astro`,
`src/components/home/ClosingBand.astro`; `src/components/features/DownloadButton.tsx`;
`src/utils/platform.ts`; `src/utils/platform.test.ts`; `src/data/guides.ts`;
`src/components/ui/Navbar.astro`; `src/components/ui/Footer.astro`;
`src/styles/global.css`; `tailwind.config.cjs`; `src/data/pageDates.ts`;
create `src/assets/footage/simecq-lobos-3620.jpg` and `public/brand/net-ink.svg`;
`LICENSE` (game footage bullet, lines 68-70) and `README.md` (line 39, footage clause);
delete `src/components/ui/HeroStage.astro` and `src/assets/screenshots/present-mode.png`.
Out: guide pages (they pick up the new nav and footer automatically),
`RelatedGuides.astro`, `BaseLayout.astro`.

#### Current state

The homepage today, in order (`index.astro`): hero with H1 "Free basketball
video analysis tool, built by a coach." and `HeroStage` (`:137-167`); the
screenshot plus three callouts (`:173-238`); a dormant demo-video block
(`:244-265`, shown only when `DEMO_VIDEO_ID` is set, and it is `''`); "How it
works" three steps with screenshots (`:271-352`); Present with
`present-mode.png` (`:360-386`); "Okay, a few more things." (`:395-420`,
including a Layout presets paragraph at `:411-414`); "Coaching guides" listing
all 10 guides (`:430-452`); FAQ with six questions and a requirements aside
(`:458-499`); FAQPage JSON-LD (`:501`); the download band on `warm-100`
(`:507-543`); SoftwareApplication and HowTo JSON-LD (`:545-547`). The HowTo
object (`:26-59`) describes the three "How it works" steps.

`src/data/guides.ts:1-21`: `interface Guide { href; label; blurb }` and 10 entries in this order: film-breakdown, for-coaches, scouting, free-alternative, vs-inbound-studio, hudl-alternatives, vs-kinovea, vs-hoopsalytics, vs-once, shot-chart.

`Footer.astro`: one flat row of all guide links, "Made by kauredo · Built by Vasco Kaufmann" (`:16-28`, links to `https://github.com/kauredo` and `https://vascokf.com?utm_source=basketballvideoanalyzer&utm_medium=website&utm_campaign=cross-link`), then Basketball Stats App (`https://basketballstatsapp.com?utm_source=basketballvideoanalyzer&utm_medium=website&utm_campaign=cross-link`), Privacy, GitHub, Issues, Releases, Donate (`https://ko-fi.com/kauredo`), Contact (`mailto:contact@basketballvideoanalyzer.com`). Keep every href.

`platform.ts:58-61` `getDownloadLabel`: `macos` → `macOS (Apple Silicon)`. `:63-71` `formatFileSize` → one decimal (`208.0 MB`).

#### Target, band by band (read the board section while building each)

Container: the board's `wrap` is `max-width: 76rem; padding: 0 2.5rem` on
desktop and `1rem` gutters at phone width. Use `max-w-[76rem] mx-auto px-4 sm:px-10`
for every band's inner wrapper and for the nav and footer. Breakpoints: the
board has two layouts, desktop and `max-width: 720px`. **The nav and the hero
switch between their phone and desktop layouts at Tailwind `sm` (640px)**,
the same breakpoint the existing Navbar toggle uses (`sm:hidden` on the
button and `window.matchMedia('(min-width: 640px)')` in its script), so the
three never disagree. The other bands go to one column below `md` (768px),
the nearest Tailwind step to the board's 720px. Two more widths are named in
the hero below. Check 1024px and 768px too: no band may scroll sideways there.

1. **Nav** (board 98-116). Keep Stage 2's mark plus single-line name, not
   the board's lockup image: PRODUCTION.md line 35 says the lockup's "Video
   Analyzer" line blurs below about 200px wide, and the board's nav lockup is
   178px (desktop) and 146px (phone). Mark 32px (`w-8 h-8`) on `sm` and up,
   28px (`w-7 h-7`) below; the name "Basketball Video Analyzer" in Space
   Grotesk 700, 1.125rem on `sm` and up, 1rem below, `whitespace-nowrap`, now
   visible at every width (drop Stage 2's `hidden min-[420px]:inline`).
   Desktop (`sm` and up): mark and name, spacer, "Guides" (`/#guides`),
   "Questions" (`/#faq`), the GitHub icon link (board's stroke icon, 22px,
   `aria-label="GitHub"`), "Download" ink button (`/#download`). Phone (below
   `sm`): mark and name, GitHub icon, the hamburger (44x44, 1px `warm-400`
   border); no Download button (the board hides it), which is what makes room
   for the name at 390. Keep the existing disclosure menu and its script
   unchanged. Bar height 80px (`sm:h-20`), 64px (`h-16`) below; keep it
   `fixed` with the full-bleed bottom hairline, and set the `<style>` to
   `body { padding-top: 4rem }` plus `@media (min-width: 640px) { body { padding-top: 5rem } }`.
   Give `#guides`, `#faq` and `#download` `scroll-mt-16 sm:scroll-mt-20` so
   anchors do not land under the bar.
2. **Hero** (board 118-231), new `HeroWorkspace.astro` plus the copy column in
   `index.astro`:
   - The figure is the app workspace drawn as markup in the app's dark tokens:
     app header (mark 30px, "SIMECQ vs Lobos, Sen. M", Layout micro-label and
     Tag / Study / Scout, Select Project, two panel icons, Stats, Settings,
     `?`), "Game recording" row with `simecq-lobos-2026-11-22.mp4` and "Add
     game", the video (the footage frame, `object-fit: cover`, 420px tall in a
     940px app), the scrub bar (played track, the `[` at 36:02 with its
     orange `36:02` label, the translucent orange marked region, the paper
     playhead), the transport with the keycap printed under each control
     (`Space`; `−1m ⌘←`, `−30s ⌥←`, `−5s ←`, `−1f ⇧←`, `+1f ⇧→`, `+5s →`,
     `+30s ⌥→`, `+1m ⌘→`; `36:20 / 1:25:39`; "Jump to time (e.g., 1:23:45,
     12:30)"; volume; `1x`; "Drawings stay 4s"; the draw toggle), and the mark
     row ("Mark In (Z)" orange outline, "Mark In: 36:02  Duration: 0:18" with
     the values in orange, "Press [M] where the play ends.", "Mark Out (M)"
     orange fill with ink text, "Clear Marks (Esc)" muted).
   - Build it as the board does: a 940px-wide inner box scaled with
     `zoom: 0.8404` (790/940) inside a 790px figure with a 1px ink border.
     Translate the inline styles into a scoped `<style>` block with the app
     tokens as custom properties at its top, read from the Tailwind theme with
     `theme()` (it works in Astro `<style>` blocks under `@astrojs/tailwind`),
     not as literal hexes: deepest `theme("colors.warm.950")`, ground
     `warm.900`, raised `ink.raised`, hairline `ink.rule`, strong rule
     `ink.rule-2`, text `warm.50`, text-2 `warm.400`, muted `warm.500`,
     accent `primary.400`. If `theme()` does not resolve in a scoped block
     (the build prints it literally), STOP and report. The only literal hexes
     in Stage 3 are the category colours, which are data.
   - Keycaps (`.kc`, scoped to `HeroWorkspace.astro`, not in `global.css`):
     Plex Mono 11px/16px, `var(--muted)`, 1px `var(--rule-2)` box,
     `padding: 0 5px; min-width: 20px`. `⌘ ⌥ ⇧ ← →` are not in the
     self-hosted Plex Mono (see Current state), and PRODUCTION's finish list
     says `⇧ ⌥ ⌘` at 10-11px read as `◇`. Draw those five as inline SVG,
     12x12, `stroke="currentColor"`, `stroke-width="1.2"`, `fill="none"`,
     `aria-hidden="true"`: `←` `<path d="M10 6H2.5M5.5 3 2.5 6l3 3"/>`,
     `→` `<path d="M2 6h7.5M6.5 3l3 3-3 3"/>`, `⇧` `<path d="M6 1.8 1.8 6.3h2.4V10h3.6V6.3h2.4z"/>`,
     `⌥` `<path d="M1.5 3h3l3.5 6h2.5M7 3h3.5"/>`, `⌘` `<rect x="4.5" y="4.5" width="3" height="3"/><circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/><circle cx="3" cy="9" r="1.5"/><circle cx="9" cy="9" r="1.5"/>`.
     `−` (U+2212) is in the font; keep it as text.
   - The outer box keeps the board's `role="img"` and its `aria-label`
     (board line 123, copy it exactly). Inner text is presentational.
   - Motion (board 34-44): playhead `left` 42.42% to 43.2%, played width the
     same, marked region width 0.35% to 1.13%, 40 s linear infinite, `both`
     fill, **only** inside `@media (prefers-reduced-motion: no-preference)`.
     The clock and Duration stay at 36:20 and 0:18 (R4-w5).
   - Image: copy `CANVAS/assets/footage.jpg` to `src/assets/footage/simecq-lobos-3620.jpg`
     and use `astro:assets` `<Image>` with `widths={[480, 800, 1200]}`,
     `sizes="(min-width: 640px) 627px, 100vw"`, `format="webp"`, `alt=""`,
     `loading="eager"` in the hero.
   - Phone crop, **below `sm` (640px)**: hide the header, game recording row,
     scrub bar, transport and "Clear Marks"; the figure is full width with
     `zoom: 1`; the video takes `aspect-ratio: 16 / 9`; the mark row wraps per
     board lines 58-63 (Mark In, Mark Out on one line, the readout full width
     below, then the hint full width).
   - From `sm` up the full workspace shows, and the 940px box shrinks to fit
     its container in three steps, because `zoom` takes a number, not a
     length: `zoom: 0.59` (555px) from 640px, `zoom: 0.73` (686px) from 768px
     (`md`), `zoom: 0.8404` (790px) from 880px (`min-[880px]`). Set the
     figure's width to match each step.
   - Caption under the figure: from `sm` up "The video pane, the scrub bar,
     and the marking controls. Z marks the start of a clip, M marks the
     end."; below `sm` "The video and the marking controls. Z marks the start
     of a clip, M marks the end." (COPY-r2).
   - Copy column, beside the figure at `xl` (1280px) and up (below 1280 the
     text column would be under 300px wide), under it below: H1 **"Break down game film on your own laptop."** (Space Grotesk
     700, 2.25rem, line-height 1.08, tracking -0.02em; 2rem below `md`), the
     sub **"I'm a basketball coach. I got tired of scrubbing through game tapes
     in VLC, so I built this free video analysis tool. Mark plays, organize
     clips, export folders. That's it."** (1.0625rem/1.55, `warm-800`), then
     `<DownloadButton release={release} client:idle variant="hero" />`.
   - `HeroStage.astro` is replaced by `HeroWorkspace.astro`. Nothing else
     imports `HeroStage`, so **delete it**.
3. **Features and track listing** (board 233-356), `FeatureTracks.astro`, a
   7-column grid at `lg` (features `col-span-3`, track list `col-span-4`), one
   column below.
   - The section opens with `<h2 class="sr-only">What it does</h2>` (the
     board shows no heading here; the page needs one so the feature headings
     sit under an `h2`). Each feature heading is an `h3`.
   - Features, from `CANVAS/COPY-r2.md` verbatim, plus one item the owner
     added back. Four full items (heading Space Grotesk 700 1.1875rem, body
     1rem `warm-700`, each row ruled), then five small-print items in a
     2-column block (1 column on phone; heading 1rem, body 0.875rem):
     1. Mark with the keyboard / Press Z where a play starts and M where it ends. Space plays and pauses, the arrows skip five seconds, and Shift with an arrow steps one frame.
     2. Categories inside categories / I keep Offense on top with Pick & Roll and Isolation under it. Build your own tree, or save it as a preset for next season.
     3. A folder per category / Export writes one folder of MP4s per category, ready for the staff drive or a USB stick.
     4. Draw on the frame / Pause on a frame and draw the screen or the closeout. The drawing goes out with the exported clip.
     5. Players / Tag who is in each clip and filter the list down to one player.
     6. Stats and a scouting report / Counts what you tagged, by category and by quarter, and saves a scouting report as a PDF.
     7. Court map / Each clip can carry the spot on the court where it happened. Click a dot on the court map and that clip plays.
     8. 11 languages / English, Portuguese, Spanish, French, German, Italian, Greek, Turkish and three more.
     9. Layout presets / Layout presets in the header set the screen up for cutting clips, reviewing them, or scouting an opponent.
        (Owner decision: the live site's wording from `index.astro:411-414`, kept as a small-print item so the homepage still names the feature.)
   - Track listing: H3 "SIMECQ vs Lobos, Sen. M" with `simecq-lobos-2026-11-22.mp4  1:25:39`
     in mono, a header row (`Clip`, `Qtr`, `In`, `Length`; on phone one
     `In · Length` cell; `warm-700`, not the board's `#8B8272`, which is
     3.40:1 on paper and fails `check:contrast` at 12px), ten rows from a data array in the component
     frontmatter. Each row: number (mono), title (500), a 0.5rem square in the
     category colour then the path in "Parent › Child" form, quarter, In,
     Length (all mono). Rows:

     | # | Title | Path | Colour | Qtr | In | Length |
     |---|---|---|---|---|---|---|
     | 1 | Horns into early drag | Offense › Pick & Roll | `#DF5D9F` | Q1 | 03:12 | 0:24 |
     | 2 | Weak-side cut off the stagger | Offense › Isolation | `#B477AC` | Q1 | 07:48 | 0:19 |
     | 3 | 2-3 zone, short corner leak | Defense › Zone Defense | `#656392` | Q2 | 18:05 | 0:31 |
     | 4 | Transition, early rim run | Transition | `#06954C` | Q2 | 24:40 | 0:22 |
     | 5 | Box-out miss, #21 crashes | Rebounding › Offensive Rebound | `#489A7B` | Q2 | 29:57 | 0:14 |
     | 6 | Full-court press break | Defense › Press | `#0B7E8C` | Q3 | 34:10 | 0:28 |
     | 7 | Post seal, left block | Offense › Post Up | `#945665` | Q3 | 41:15 | 0:26 |
     | 8 | Turnover on the skip pass | Turnovers | `#E05E6B` | Q3 | 47:33 | 0:12 |
     | 9 | ATO: floppy for the corner three | Special Plays | `#9D810C` | Q4 | 1:12:20 | 0:35 |
     | 10 | Man-to-Man, switch everything | Defense › Man-to-Man | `#3593C9` | Q4 | 1:19:04 | 0:41 |

     Row 4 has the `warm-100` fill (inside the column, R2-w9), a bold title
     and, under its path, a down-arrow SVG (board: `<path d="M6 1.5v8.5M2.5 6.5 6 10l3.5-3.5"/>`,
     12px) and "On screen below" in `warm-900`. It is a marker, not a button.
     The last row's bottom rule is ink. Footer line: "10 clips" and the total
     length in mono, **computed from the rows**: 4:12. Owner decision: the
     board, BRIEF and LEDGER print 4:52, but the ten lengths add up to 4:12.
     Phone grid per board lines 79-85 (`1.75rem 1fr 4.25rem`, title spans two
     rows, quarter under the number, In top right, Length under it).
   - Category colours are data: they appear only as the squares and the
     Present chip, never on UI.
4. **Present band** (board 358-406), `PresentBand.astro`, on ink
   (`bg-warm-900 text-warm-50`, class `ground-ink`). Left (2 of 7 columns):
   H2 "Play them back in front of the team" (Space Grotesk 700 1.75rem) and
   COPY-r2's body ("Filter to the clips you want and hit Present. They run
   back to back, full screen, with the clip title and count under the picture
   so you know how many are left. No dragging files into a separate player ten
   minutes before practice.") in `warm-400`. Right (5 of 7): the real Present
   screen as markup, `role="img"` with the board's `aria-label` (line 367):
   black box, 1px `ink-rule` border, the footage (aspect 1244/700), ten 6px
   progress segments with 4px gaps (three played at paper 60%, the fourth
   orange `primary-400`, six at paper 18%), then "Clip **4** of 10" (mono), the
   title "Transition, early rim run" (600, 1.75rem) and the filled chip
   "Transition" (`#06954C` fill, the category colour as data, ink text, 700);
   on the right three 38px controls outlined in `ink-rule-2` (previous, pause, next) and "Auto-advance to next clip"
   with the switch drawn on (paper track, ink knob right, "On"). Phone rules
   per board lines 68-73 (padding 1rem, no exit icon, caption stacks, title
   wraps at 1.375rem). The exit icon is the board's 28px `×` top right on desktop.
5. **Guides** (board 408-420), `id="guides"`, top hairline. H2 "Coaching
   guides" (1.75rem). A 2-column list (1 column on phone) of the four guides
   whose `group` is `"guide"` (below), each a block link: title Space Grotesk
   500 1.0625rem, blurb 0.875rem `warm-700`, ruled rows under an ink top rule,
   hover fill `warm-200` and underlined title. No intro line (R4-w7 cut it).
   Then one line: "How it compares: " followed by the five `"compare"`
   guides by their short name, comma-separated, each a `.plat`-style link in
   `warm-900`.
   Change `src/data/guides.ts`: add `group: 'guide' | 'roundup' | 'compare'`
   and an optional `short?: string` to `Guide`, and set them:
   film-breakdown, for-coaches, scouting, shot-chart → `'guide'`;
   hudl-alternatives → `'roundup'` (a five-tool roundup; it shows in the
   footer's Guides column and the nav menu, not in the homepage list, as on
   the board); free-alternative `short: 'Hudl'`, vs-inbound-studio `'Inbound Studio'`,
   vs-kinovea `'Kinovea'`, vs-hoopsalytics `'Hoopsalytics'`, vs-once
   `'Once Sport Analyser'` → `'compare'`. Keep the array order and every
   existing field. `RelatedGuides` and the nav menu keep listing all 10.
6. **FAQ and requirements** (board 422-459), `id="faq"`, `bg-warm-100`, top
   hairline `warm-300`. H2 "Questions coaches ask". Edit the `faq` array:
   remove "Does it run on Mac and Windows?" (R2-w2 folds it into the
   requirements); keep the other five in this order: Is it really free?,
   Does it upload my game film anywhere?, Does it work offline?, Can I export
   to Sportscode, Hudl or Excel?, Which video files does it open?. Keep the
   live answers (Stage 1's wording; and, by owner decision, the live
   video-files answer, which is newer than the board's). Add `wide: true` to the export
   item. Render a 3-column grid at `lg` under an ink top rule: each item an
   `h3` (Space Grotesk 700 1.0625rem) and a `p` (0.9375rem/1.55 `warm-700`);
   the `wide` item spans 2 columns. That fills rows 3+2+... with no hole: row
   one is free, upload, offline; row two is export (2 columns) and video files.
   One column on phone. The FAQPage JSON-LD keeps building from the same
   array, so it drops the Mac question too.
   Requirements below, after a `warm-400` rule: H3 "System requirements" and a
   4-column `dl` (1 column on phone): Windows "Windows 10 or later, 64-bit";
   macOS "macOS 11 or later, Apple Silicon only (M1 or newer). There is no
   build for Intel Macs."; Linux "64-bit, .deb (Ubuntu 18.04 or later) or
   .rpm"; Memory and disk "4 GB of RAM (8 GB recommended), 2 GB free plus room
   for your clips".
7. **Closing band** (board 461-494), `ClosingBand.astro`, `id="download"`,
   ink, `ground-ink`. Left (4 of 7): H2 **"Free, and the code is public."**
   (Space Grotesk 700 2.75rem, tracking -0.02em; 2rem on phone), sub **"Your
   film stays on your computer."** (Space Grotesk 500 1.375rem `warm-400`),
   body **"There is no account and no paid version, and the code is on GitHub
   under the AGPL. If something breaks or you want a feature, open an issue
   there."** (`warm-400`, max 36rem), then
   `<DownloadButton release={release} client:idle variant="band" />`.
   Right (3 of 7, `aria-hidden`): the large mark (`Mark.astro`) in
   `warm-400` (`#BFB39C`) at 364px wide, its top at -13% of its width so the
   board's top aligns with the H2; the knots hanging under the hoop: a div
   with `background: url(/brand/net-ink.svg) repeat; background-size: 32px 19.2px`,
   `clip-path: polygon(0 0,100% 0,70% 100%,30% 100%)`, a mask fading from 55%
   to transparent, 30% of the mark wide, starting 72% down the mark and
   ending 24px above the band's bottom edge (board line 489 for the exact
   `calc()` values, including the `--w` custom property). Copy
   `BRAND/pattern.svg` to `public/brand/net-ink.svg`. Phone: the mark is
   146px wide, sits above the H2 (`order: -1`), and its knot column follows
   board lines 86-88.
8. **Footer** (board 497-541), on paper. Four columns `1.2fr 1fr 1.2fr 1.2fr`
   at `lg`: (1) the lockup 52px tall (`h-[3.25rem]`, 211px wide, so above the
   200px floor; the board's 48px would be 194px) from `lockup-paper.svg`, as
   an `<img>` with `alt="Basketball Video Analyzer"`, and "Made by
   <a>Vasco Kaufmann</a><br>(<a>kauredo</a> on GitHub)" with the two existing
   hrefs; (2) H2 "Guides": the `'guide'` and `'roundup'` entries (so "Hudl
   alternatives for basketball" sits here, R4-w1); (3) H2 "Compared with":
   the five `'compare'` entries by their full label; (4) H2 "Project":
   "<a>Basketball Stats App</a> (my stat-keeping app)", Privacy (`/privacy/`),
   GitHub, Issues, Releases, Donate, Contact. Headings Space Grotesk 700
   0.875rem `warm-900`; links 0.8125rem `warm-700`, no underline, underline on
   hover. Phone: two columns, the first and last columns span both, the
   Project list itself in two columns, every `li` at least 44px tall with a
   `warm-300` bottom rule (board lines 74-78).

#### `DownloadButton` in Stage 3

Replace Stage 1's `phone` prop with `variant?: "plain" | "hero" | "band"`
(default `"plain"`, which every guide page uses unchanged). The hydrated
button keeps `download-btn` and `btn-lg`. The SSR fallback changes (below);
if that leaves `.btn` and `.btn-secondary` unused, delete those two rules from
`global.css` in the same commit and say so in the PR
(`grep -rnw "btn\|btn-secondary" src --include='*.astro' --include='*.tsx'` → no output first).

Add to `platform.ts` (pure, tested):

```ts
/** The desktop platforms other than this one; all three when it is unknown or a phone. */
export function otherPlatforms(platform: Platform): Array<"windows" | "macos" | "linux"> {
  const all = ["windows", "macos", "linux"] as const;
  return all.filter(p => p !== platform);
}
```

Change `getDownloadLabel`: `macos` → `"Mac"` (the button reads "Download for
Mac", R1-w9). Change `formatFileSize` to whole numbers from MB up
(`218045867` → `"208 MB"`, R4-w8), keeping one decimal for KB.
Add `export function platformSublabel(platform: Platform, version: string, size: string): string[]`
returning `["Apple Silicon (M1 or newer)", `${version} · ${size}`]` for
`macos` and `[`${version} · ${size}`]` otherwise. The hero prints the lines
stacked; plain and band join them with `" · "`.

Rules that apply to every variant:

- **Lists of platforms** are joined with
  `new Intl.ListFormat("en", { type: "conjunction" }).format(names)`
  ("Windows and Linux"; "Windows, macOS, and Linux"), rendered as links by
  formatting with placeholders or by `formatToParts`. No hand-written joins.
- **"Also for" links point at the platform's own file**:
  `getRecommendedDownload(release.platforms, p)?.url ?? RELEASES_URL`
  (`RELEASES_URL` is the export from `src/utils/fallback.ts`, Stage 1).
  Phone rows keep `RELEASES_URL`: a phone cannot run any of the files.
- **The Intel link stays.** Whenever the detected platform is `macos` and
  `getIntelMacDownload(release.platforms)` returns a file, every variant
  (plain, hero, band) shows "Intel Mac? Download the Intel build" under the
  button, linking to that file, as `DownloadButton.tsx:152-165` does today.
  Style it as a `.plat` link (`warm-700` on paper, `warm-400` on ink).
- **Every download link reports.** The main button, the Intel link, each
  "Also for" link and each phone row call Stage 1's `trackDownload` with the
  platform, `release.version` and the file type (or `"release-page"`).
- **No layout shift.** The server renders the `unknown` state. Make it an
  `<a href={RELEASES_URL} className="download-btn btn-lg ...">` with the same
  inner structure as the hydrated button: the download icon, a label
  ("Download"), and the same number of sublabel lines (hero: two lines,
  "Windows, macOS and Linux" and `{release.version}`; plain and band: one
  line, `{release.version}`). The box must be the same height before and
  after hydration (checked in Step 3.4).
- **Remove what this leaves unused**: `getPlatformIcon` (the board's single
  download icon replaces the per-platform icons) and the `showVersion`,
  `showSize` and `size` props if no page passes them
  (`grep -rn "showVersion\|showSize\|size=" src/pages src/components --include='*.astro'` → no output first; at `43b2d9d` no page passes them).
- Ink-band colours use the Tailwind tokens from Step 3.2 (`border-ink-rule`,
  `border-ink-rule-2`, `hover:bg-ink-raised`), never literal hexes.

Render, by variant and detected platform (platform names via `getPlatformDisplayName`):

| | Desktop (macos, windows, linux) | `mobile` | `unknown` (server render, odd UA) |
|---|---|---|---|
| `plain` | the button (download icon from board line 221 `<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/>`, label, sublabel joined), plus the Intel link when the release has one | sentence + the three links (Stage 1) | the fallback link described above |
| `hero` | the ink button (sublabel stacked, `warm-400` mono 0.8125rem), the Intel link when the release has one, then a `p` (0.875rem `warm-700`, flex wrap, gap 0.25rem 1.25rem): "Also for <links to otherPlatforms>" and "Free & open source" | the sentence ("It runs on a laptop or desktop, not on a phone.", 1rem `warm-900`), then the `p`: "<Windows>, <macOS>, and <Linux>" links and "Free & open source" | fallback link, then the `p` with all three links and "Free & open source" |
| `band` | a row: the **paper** button (`download-btn download-btn-paper`: `bg-warm-50 text-warm-900 hover:bg-warm-100`, sublabel `warm-700`) and a "View on GitHub" link (1px `ink-rule-2` border, paper text, Space Grotesk 500); the Intel link when the release has one; under it a mono 0.8125rem `warm-500` line "Also for <links> · {version}" | three full-width rows, each an `<a href={RELEASES_URL}>` at least 48px tall with an `ink-rule` hairline and `ink-raised` hover, Space Grotesk 500 1.0625rem, the platform name, the file types in `warm-400` DM Sans ("· .exe", "· .dmg, Apple Silicon", "· .deb or .rpm"), and the board's right-arrow SVG (`<path d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5"/>`, `warm-400`); under them "View on GitHub" as a 44px-tall text link and the version in mono | fallback link and the GitHub link, then the line with all three links |

All links in the notes use the `.plat` style: underline in `warm-400`,
`underline-offset: 3px`, the underline turns `currentColor` on hover. Add
`.plat` to `global.css` `@layer components` so markup and the island share it.

The sentence therefore shows once on the homepage (hero) and once on each
guide page (plain), never in the band (R3-w6).

#### Steps

##### Step 3.0: Branch and before screenshots

`git -C WT switch -c feat/site-rebrand-home`. Dev server running.
`EXTRA_WIDTHS=1024,768 node scripts/.shots.mjs stage3 before / /film-breakdown/ /privacy/`.

**Verify**: `ls SHOTS/stage3` → 12 files named `stage3-<home|film-breakdown|privacy>-<1280|1024|768|390>-before.png`.

##### Step 3.1: Platform helpers, tests first

Add four `test()`s to `platform.test.ts`:

1. `otherPlatforms`: `("macos")` deep-equals `["windows", "linux"]`, `("windows")` → `["macos", "linux"]`, `("mobile")` and `("unknown")` → all three.
2. `getDownloadLabel("macos")` → `"Mac"`.
3. `formatFileSize(218045867)` → `"208 MB"`; `formatFileSize(1536)` → `"1.5 KB"`.
4. `platformSublabel("macos", "1.17.0", "208 MB")` → `["Apple Silicon (M1 or newer)", "1.17.0 · 208 MB"]`; `platformSublabel("windows", "1.17.0", "210 MB")` → `["1.17.0 · 210 MB"]`.

Watch them fail, then implement.

**Verify**: test command → `fail 0`.

##### Step 3.2: `guides.ts`, tokens, shared CSS

- `guides.ts` as described in band 5.
- `tailwind.config.cjs`: add the ink tones the bands need, beside `warm`:
  `ink: { raised: "#23201A", rule: "#37322A", "rule-2": "#4A443A" }`
  (app dark tokens from BRIEF, used on the ink bands and in the drawings of
  the app). The deepest tone (the video well) uses the existing `warm-950`;
  do not add a token for it.
- `global.css`: `.plat` and `.download-btn-paper`. `.kc` stays scoped to
  `HeroWorkspace.astro`.

**Verify**: `npm run build` → exit 0. `node --experimental-strip-types --test src/data/pageDates.test.ts` → `fail 0`.

##### Step 3.3: Build the components and the page

Build in this order, checking each in the dev server at 1280 and 390 before
the next: Navbar, `HeroWorkspace` and the hero, `FeatureTracks`,
`PresentBand`, guides and FAQ (inline in `index.astro`), `ClosingBand`,
Footer. `index.astro` order: hero, features and track listing, the dormant
demo-video block (unchanged, still behind `DEMO_VIDEO_ID`), Present band,
guides, FAQ, closing band. Do not add a `<main>`: `BaseLayout` already wraps
the page in one.

In the frontmatter: remove `howToSchema` and its `<script>` (its three steps
are no longer on the page, and structured data has to describe visible
content); remove the `HeroStage`, `presentImg`, `projectOrgImg`,
`categoryMgmtImg` and `clipLibraryImg` imports; keep `videoCuttingImg` (the
`SoftwareApplication` `screenshot` still uses it) and `softwareSchema`
unchanged; keep `faqSchema` built from `faq`.

Delete `src/components/ui/HeroStage.astro` and
`src/assets/screenshots/present-mode.png` (`git rm`); nothing else uses them
(`grep -rn "HeroStage\|present-mode" src` before deleting must show only
`index.astro`).

Set `pageDates['/'].modified` to today.

Footage clause, now that the homepage carries a game frame:
- `LICENSE:68-70`: "Game footage. The screenshots show the app playing film
  of real games." becomes "Game footage. The screenshots, and the frame in
  src/assets/footage/ that the homepage's drawings of the app use, show film
  of real games." Keep the rest of the bullet.
- `README.md:39`: "the game footage in the screenshots belongs to whoever
  recorded it" becomes "the game footage in the screenshots and on the
  homepage belongs to whoever recorded it".

**Verify**: `npm run build` → exit 0, then:
- `grep -c "Break down game film on your own laptop." dist/index.html` → `1`
- `grep -c "That's it." dist/index.html` → at least `1` (it may be HTML-escaped as `That&#39;s it.`; grep for `it\.</p>` if so)
- `grep -o '"@type":"Question"' dist/index.html | wc -l` → `5`
- `grep -c "Does it run on Mac and Windows" dist/index.html` → `0`
- `grep -c '"HowTo"' dist/index.html` → `0`; `grep -c '"SoftwareApplication"' dist/index.html` → `1`
- `grep -c "Okay, a few more things\|How it works" dist/index.html` → `0`
- `grep -c "On screen below" dist/index.html` → `1`
- `grep -c "Hudl alternatives for basketball" dist/index.html dist/film-breakdown/index.html` → at least `1` each
- `grep -oE 'href="/[a-z0-9-]+"' dist/index.html dist/film-breakdown/index.html` → no output (every internal link ends in a slash)
- `grep -c 'rel="canonical"' dist/index.html` → `1`
- `grep -rn "HeroStage\|present-mode" src` → no output
- `grep -rnE '\brounded(-[a-z0-9]+)?\b' src --include='*.astro' --include='*.tsx' --include='*.css' | grep -v rounded-full` → no output (`rounded-full` and `border-radius: 50%` on the scrub playhead and the Present switch are circles, allowed)
- `grep -rn "getPlatformIcon\|showVersion\|showSize" src` → no output
- `grep -c "trackDownload(" src/components/features/DownloadButton.tsx` → at least 5 (main, Intel, also-for, phone rows, and the definition)
- `grep -n "Intel Mac? Download the Intel build" src/components/features/DownloadButton.tsx` → matches
- `grep -n "Intl.ListFormat" src/components/features/DownloadButton.tsx` → matches
- `grep -rn "releases/latest" src | grep -v fallback.ts` → no output
- `grep -rnE '#(37322A|4A443A|23201A|12100D)' src/components src/pages` → no output (tokens, not hexes)
- `grep -n "IBM\|footage" LICENSE README.md` → the footage lines name the homepage frame
- test command → `fail 0`

##### Step 3.4: Responsive check and after screenshots

`EXTRA_WIDTHS=1024,768 node scripts/.shots.mjs stage3 after / /film-breakdown/ /privacy/`.

**Verify** the printed lines: `"overflowX":false` for every route and
width; `stage3 home 390 after` → `"macInstaller":false,"phoneLine":1`;
`stage3 home 1280 after` → `"macInstaller":true,"phoneLine":0`. `SHOTS/stage3`
holds 12 `-before.png` and 12 `-after.png` files.

No layout shift: in Playwright (or Chrome DevTools with JavaScript disabled,
then enabled), load `/` at 1280 twice, once with `javaScriptEnabled: false`,
and read `document.querySelector(".download-btn").getBoundingClientRect().height`
in the hero each time. The two heights differ by at most 2px.

Put `stage3-home-1280-after.png` beside
`CANVAS/final-renders/Final-Website.png` and walk them band by band: same
order, same rules, same copy, the Download button's top above y 700
(R1-w1), the knots ending inside the ink band. On `stage3-home-390-after.png`:
the mark and the one-line name in the nav, video plus mark row only in the
hero, the sentence once, the track rows in the
three-column phone grid, the 146px mark above "Free, and the code is
public.", three platform rows with `→`, the footer in two columns. Tab
through the page once: every link and button shows the ink ring on paper and
the paper ring on the two ink bands.

#### Tests

New in `platform.test.ts`: the four tests of Step 3.1 (total 23). The FAQ and
JSON-LD agreement is structural (one array) and checked by the dist greps.

#### Done criteria (Stage 3)

- [ ] Every verification in Steps 3.1 to 3.4 holds
- [ ] Dev server stopped, then `npm run check:contrast` → exit 0, last line `N route(s): no AA failures`. Save its full output to `SHOTS/stage3/contrast.txt` (Stage 4 quotes it)
- [ ] `ls src/components/home` → `ClosingBand.astro FeatureTracks.astro HeroWorkspace.astro PresentBand.astro`
- [ ] `grep -rn "phone=" src` → no output (Stage 1's prop is gone; `variant` replaced it)
- [ ] `grep -n "download-btn\|btn-lg" src/components/features/DownloadButton.tsx` matches, and every class the component uses still has a rule in `global.css`
- [ ] `git -C WT status --short` lists only Stage 3's in-scope files
- [ ] The PR description lists: HowTo JSON-LD removed with its band; the owner decisions (total 4:12 computed from the rows, Layout presets kept as a small-print item in the live wording, the live video-files FAQ answer); the nav's mark plus one-line name instead of the board's lockup (PRODUCTION.md:35); the Intel link kept in every variant; the `sm`, 768, 880 and 1280px breakpoints and the three `zoom` steps chosen where the board has none; the track header in `warm-700` for contrast; any `global.css` rules deleted as orphans

#### STOP conditions (Stage 3)

- The hero figure cannot fit 790px beside a copy column at 1280 without the
  page scrolling sideways. Measure and report rather than shrinking the type.
- At 390 the nav's one-line name wraps or pushes the GitHub icon or the
  hamburger off the bar. Report the measured widths; do not swap in the lockup.
- `zoom` renders the app mock wrongly in Chrome or Firefox (check Firefox
  126+ if available). Report; do not switch to `transform: scale` silently,
  it changes layout size.
- The FAQPage JSON-LD and the visible FAQ come from two different arrays at any point.
- Any guide page loses its CTA or shows the phone sentence twice.
- A feature in COPY-r2 needs wording changes to fit. Report the line; do not rewrite approved copy.

#### Do not decide (Stage 3)

Already decided by the owner (do not reopen): the track total is computed
from the rows (4:12); Layout presets comes back as small-print item 9 in the
live wording; the live video-files FAQ answer stays; the focus ring is the
text colour; Android is treated like iPhone. Still open:

- PRODUCTION's open owner calls: Offense › Fast Break and top-level Transition
  both in the default preset; Transition's green near the Rebounding greens.
  The site draws `#06954C` for Transition as the board does; do not re-hue.
- PRODUCTION "Polish (not yet on the boards)": a larger hero crop showing only
  video and mark row on desktop. Not on the board; do not do it.
- PRODUCTION finish: the footage frame is a 1470px upscale and looks soft;
  real 2x captures need the owner (or the app's rebrand) to export them.
- macOS 11 and Ubuntu 18.04 in the requirements: PRODUCTION asks for them to be
  checked against the shipped Electron version. Keep the live strings.
- "Court map" (app and feature list) vs "Shot charts from game film" (guide
  title and URL): leave both.

### Stage 4 · Rewrite DESIGN.md and design-system.md for the new identity

#### Scope

In: `docs/DESIGN.md`, `docs/design-system.md`, `CLAUDE.md` line 9,
`README.md` layout bullets, `public/llms.txt` only where the greps in Step
4.3 find stale text. Out: code, the app repo's docs, `docs/audit-2026-11.md`,
`docs/design-audit-2026-09-07.md` (historical records).

#### Current state

- `docs/DESIGN.md` (569 lines): headings at lines 1 (Design system: Scorebook),
  21 (The direction), 40 (Colour: app dark, app semantic, site warm paper, the
  accent `#0B7972`/`#075450`/`#3ED0C2`, category colours with the old Material
  oranges), 154 (The mark: the measured basketball, `mark.svg` and
  `mark-small.svg`, build-icons), 229 (Type: Space Grotesk, Plex Sans, Plex
  Mono; the site's scale table with a 60px H1), 306 (Motion: HeroStage), 345
  (Structure: no court line work), 385 (Contrast, teal numbers), 462 (Focus:
  the accent's theme face), 492 (Chosen but not built). Its opening rule:
  "Read the tables below as the shipped values ... hexes below are read from
  `tailwind.config.cjs` and `app/src/renderer/styles/variables.css`."
- `docs/design-system.md:49-68` keep-list: "The `└` branch glyph in category
  chips"; the quarter row "with 'Shot location (optional)' beneath it" (the
  app now says "Court location (optional)", `en.json:233`); the YouTube line
  quoted as "This relies on YouTube's service and may not always work." (now
  "This relies on YouTube and Vimeo and may not always work."); "The Select
  Project screen: dashed green create affordance, solid card for import, muted
  card for YouTube". `:100-114` hard constraints: "The category palette owns
  the orange band" with the old Material hexes; "It currently declares no
  typeface". `:21-26`: "One landing page and six guide and comparison pages".
  `:10-11`: "At the time of writing `DESIGN.md` is stale".
- `CLAUDE.md:9`: "`docs/DESIGN.md` holds the tokens (Scorebook: warm paper, teal accent, 1px rules)".
- `README.md:31`: "`src/pages/`: the home page plus six guide pages"; `:31`
  also "the footer and the related-guides block read it".

#### Target

`docs/DESIGN.md` rewritten, 250 to 400 lines, keeping the file's rule that
tables are shipped values. Sections, in order (pull values from
`tailwind.config.cjs`, `global.css` and the Stage 3 components as built, and
from `CANVAS/BRIEF.md` and `System.dc.html` where the site does not hold them):

1. **Design system: Scorebook** intro: rebranded 2026-11-28 (canvas link,
   `marketing/rebrand-canvas/`); `design-system.md` is the other half; the
   shipped-values rule and where hexes are read from.
2. **The direction**: hairlines on full-bleed bands, each band one job, no
   cards, no shadows, radii 1px or less (the app icon's rounded square is the
   one exception), no fills without a function. Drop the "not built" history
   paragraphs that no longer apply.
3. **Colour**: paper `#F6F2EA` and ink `#1B1813` carry the name; rust
   `#AD430D` on paper (white on rust 5.86:1, rust on paper 5.25:1), orange
   `#FF964F` on ink (8.2:1; ink text on it, never white); never swap them.
   One accent, one job: pause and playback. On the site that is the lockup's
   pause bars and the drawings of the app (the marked region, Mark In, Mark
   Out, Duration, the current Present segment); the Download button is ink on
   paper and paper on ink. The warm scale table (values unchanged, jobs as
   in `tailwind.config.cjs`) and the `ink` tones from Stage 3. The app's dark
   and light tokens from BRIEF go under the heading **"The app (approved,
   not yet shipped)"** while `app/src/renderer/styles/variables.css` still
   has `--color-primary: #0b7972`; if the app's rebrand has shipped by the
   time you write this, read them from that file instead and drop the
   qualifier. Danger only for what destroys. Category colours are data: the
   new default palette from LEDGER (new projects only), its rules (every pair
   at least ΔE 25.3, at least 3:1 on ink and on paper, at least ΔE 35 from
   rust and 28 from orange and the greys), and the note that lanes need a
   second signal for colour-blind users.
4. **The mark**: a backboard that is also a video screen, the playhead on
   its track, the net below; the wordmark's pause-bar "ll". Lockups (horizontal
   on paper and on ink, aspect 640:158, used only at 200px wide or more
   (PRODUCTION.md:35: its "Video Analyzer" line blurs below that); below
   200px the mark plus the one-line name in Space Grotesk 700, as the nav
   does, or the mark alone). The 16px small-size cut exists only as
   `favicon-16x16.png` and the ICO's 16px frame; `favicon.svg` is the full
   mark because browsers draw it at any size. The app icon. Files in `src/assets/brand/`,
   `scripts/build-icons.mjs` (what it copies and what it renders), and
   `scripts/build-og-image.mjs` with `scripts/og-image.html` for the social image.
5. **Type**: site Space Grotesk (display), DM Sans (body), IBM Plex Mono
   (versions, timecodes, keycaps), all self-hosted through fontsource; Plex
   Mono's subsets lack `← → ⌘ ⌥ ⇧`, so the site draws those as SVG. The site's
   scale as shipped in Stage 3 (measure it in the browser): H1 36px beside
   the hero shot (32 on phone), band H2 44 (32 on phone), H2 28, feature
   heading 19, link title 17, lead 17, body 16, small 14, mono 13. The app's
   type (Plex Sans, Plex Mono for every number, Space Grotesk for the project
   title and panel headings; Space Grotesk has no Greek).
6. **Pattern and device**: the net has one use, knots hanging under the
   mark's hoop (80x48 tile, `#50483C` on ink, drawn at 0.4 scale; a column 30%
   of the mark wide starting under the hoop, tapering, fading from 55%, ending
   24px above the band's edge), in two places only: the site's ink download
   band and the app's empty video well. Never a field, a strip or a
   background. The playhead on its track (4px bar, 12px round playhead in the
   accent) is the progress and loading shape.
7. **Motion**: 120ms hover and press, 200 to 240ms panels and popovers,
   easing `cubic-bezier(.2,.8,.2,1)`; loops only for the playhead and progress
   (the hero's 40s playhead and marked region); everything inside
   `prefers-reduced-motion: no-preference`. Note that the scroll-stage ball
   (`HeroStage.astro`) was removed on the rebrand and why (the board opens on
   the product).
8. **Structure**: the homepage bands in order, one job each; still no court
   line-work.
9. **Contrast**: the pairs that matter (rust and orange as above; `warm-700`
   on paper 6.53:1; `warm-600` 3.40:1, which fails AA as text, so the
   rebuilt homepage uses none, the track header included; `warm-400`
   `#BFB39C` on ink 8.55:1), then the measured result: quote the last line
   of `SHOTS/stage3/contrast.txt` (`npm run check:contrast`, Stage 3) with
   its route count and the date, and say that `scripts/check-contrast.mjs`
   walks every text node of every built route against its rendered ground.
   If either Stage 2's or Stage 3's file is missing, rerun the command on
   this branch (dev server stopped) and quote that.
10. **Focus**: 2px solid outline in the text colour, 2px offset; ink on
    paper, paper on the ink bands (`.ground-ink`); `outline`, not
    `box-shadow`; `:focus-visible` only. Why not `currentColor` (the paper
    label on the ink button).
11. **Rejected**, from LEDGER and System: the net as strips, perforation or a
    field; paper round the video in light; the Present category as a colour
    block; a quarter row in the mark band; `×` and squares as status glyphs;
    the legend in the lane column; the status word "Cut"; the three marked
    region shapes that lost round 4; Select Project R3 as one change; the
    measured basketball mark and the scroll-stage hero.
12. **Chosen but not built**: the app's rebrand (until shipped), real 2x
    captures for the site, the finish items from PRODUCTION that remain open.

`docs/design-system.md` amended, not rewritten (keep its voice):

- `:10-11`: drop "At the time of writing `DESIGN.md` is stale ..."; say it
  holds the tokens as of the 2026-11-28 rebrand.
- `:21-26`: "six guide and comparison pages" → "ten guide and comparison pages".
- Keep-list: the `└` item becomes: "**The `└` branch glyph in tree views**
  (timeline lanes, the category manager). On a single line (cards, tables,
  the site) a path reads `Offense › Pick & Roll`." The quarter row line says
  "Court location (optional)". The YouTube line quotes "This relies on YouTube
  and Vimeo and may not always work." The Select Project line becomes "a
  two-pane launcher with last night's game first".
- Anti-references: add "court line-work decoration on the site".
- Hard constraints: replace the orange-band paragraph with the new rule
  (rust and orange belong to the brand; the default category palette keeps
  ΔE 35 from rust and 28 from orange); replace "It currently declares no
  typeface" with the shipped type (Plex Sans and Plex Mono in the app).
- Add two short sections after the keep-list: **Brand devices do a job** (the
  mark and the playhead track go where something is empty, loading or
  closing; the net only hangs from the hoop) and **Pattern rule** (one
  sentence pointing at DESIGN.md's section 6).

#### Steps

##### Step 4.0: Branch

`git -C WT switch -c docs/site-rebrand`.

##### Step 4.1: Check whether the app has shipped its rebrand

`grep -n "color-primary:" /Users/kauredo/code/personal/basketball-video-analyzer/app/src/renderer/styles/variables.css`
(after `git -C /Users/kauredo/code/personal/basketball-video-analyzer/app fetch origin`, read `origin/main` with
`git -C .../app show origin/main:src/renderer/styles/variables.css | grep -n "color-primary:"`).

**Verify**: if it prints `#0b7972`, write the app's tokens as "approved, not
yet shipped". If it prints `#ff964f` or `#ad430d`, read the app tokens from that file.

##### Step 4.2: Rewrite `docs/DESIGN.md`, amend `docs/design-system.md`

As in Target. Then `CLAUDE.md:9` → "`docs/design-system.md` says who the site
is for; `docs/DESIGN.md` holds the tokens (Scorebook: paper and ink, rust on
paper and orange on ink, 1px rules). Match them." `README.md:31` → "the home
page plus ten guide pages ... `src/data/guides.ts` is the one list of guides;
the nav menu, the homepage, the footer and the related-guides block read it."

**Verify**:
- `grep -niE "teal|0B7972|075450|3ED0C2" docs/DESIGN.md docs/design-system.md CLAUDE.md README.md`
  → only lines that say teal was retired (in "Rejected" or the intro). No line
  presents teal as current.
- `grep -n "Parent › Child\|Offense › Pick & Roll" docs/design-system.md` → at least one line.
- `grep -n "└" docs/design-system.md` → the tree-views line.
- `grep -n " — " docs/DESIGN.md docs/design-system.md` → no output (no em dashes, house rule).
- `grep -c "HeroStage" docs/DESIGN.md` → only in the sentence saying it was removed.
- `wc -l docs/DESIGN.md` → between 250 and 400.

##### Step 4.3: `llms.txt` and README sweep

**Verify**:
- `grep -niE "teal|colou?r|accent" public/llms.txt` → no output today; if a
  line appears, it describes colour and must match the new identity.
- `grep -n "YouTube" public/llms.txt` → only lines that also say Vimeo (Stage 1 fixed them).
- Leave "keep/cut/review" in `llms.txt` alone: the "Discard" rename is the
  app's change and ships with the app (see Do not decide).
- `npm run build` → exit 0 (docs only, but the gate runs every stage).

#### Tests

None (docs only). Test command still `fail 0`.

#### Done criteria (Stage 4)

- [ ] The greps in Steps 4.2 and 4.3 hold
- [ ] `git -C WT status --short` lists only Stage 4's in-scope files
- [ ] The app tokens in DESIGN.md are labelled to match Step 4.1's result

#### STOP conditions (Stage 4)

- A value the docs must state cannot be read from the shipped code or the
  spec files (do not invent a number; write `[to measure]` and report it).
- The rewrite drifts into changing code or tokens. Docs follow the code here, never the reverse.

#### Do not decide (Stage 4)

- "Cut" → "Discard": an owner decision for the app, in all 11 locales. The
  site's `llms.txt` changes when the app release ships it, not before.
- Whether to amend the keep-list further than the ledger says (the ledger
  settles only the `└` / `›` rule).

## Test plan

- Automated, per stage, with the test command: Stage 1 adds phone detection
  (6 user agents, the null recommendation, `detectPlatform` under iOS);
  Stage 3 adds `otherPlatforms`, the "Mac" label, `formatFileSize` and
  `platformSublabel`. Model: `src/utils/platform.test.ts`.
- Build gate and dist greps per stage (FAQPage count, no HowTo, canonical,
  og:image, trailing slashes, the copy facts).
- Visual, per stage, with `scripts/.shots.mjs`: before and after at 1280
  (desktop Mac) and 390 (iPhone 13 UA), plus 1024 and 768 in Stage 3,
  saved as `SHOTS/<stage>/<stage>-<page>-<width>-<before|after>.png` for the
  orchestrator to publish; `overflowX` false everywhere; `macInstaller` false
  and `phoneLine` 1 on the iPhone.
- Contrast: `npm run check:contrast` passes in Stages 2 and 3.

## Done criteria

- [ ] Stages 1 to 4 each meet their own Done criteria, on four branches stacked in order
- [ ] On the Stage 4 branch: test command `fail 0` with at least 23 tests; `npm run build` exits 0
- [ ] `grep -rniE '0B7972|075450|3ED0C2|11, ?121, ?114' src public scripts tailwind.config.cjs` → no output
- [ ] `scripts/.shots.mjs` is not tracked (`git -C WT ls-files scripts | grep shots` → no output)
- [ ] `SHOTS/stage1` to `SHOTS/stage3` hold every before and after PNG the stages list, and your final report names the folder
- [ ] The Status cell of row 050 in the app repo's `plans/README.md` is updated (do not add a row)

## STOP conditions

Stop and report back, do not improvise, if:

- The Precondition fails, or the drift check at Stage 1 shows changes and an excerpt no longer matches.
- A step's verification fails twice after a reasonable fix attempt.
- A change seems to need a file outside the stage's in-scope list.
- The spec files contradict each other in a way this plan does not already
  resolve (the plan resolves: board over System for page-level sizes; the
  System focus rule over the board's `currentColor`; live facts over stale
  board strings).
- Anything would push a branch or open a PR without the operator asking.
  Never push to `pr-assets` yourself; hand the shot paths to the orchestrator.

## Maintenance notes

- The accent hex now lives in four places with nothing checking they agree:
  `tailwind.config.cjs` `primary`, `global.css` `--accent-rgb`, the brand SVGs
  in `src/assets/brand/`, and the app's `--color-primary` (still teal at
  `12c8166`). When the app ships its rebrand, its tokens and the site's must
  match BRIEF.
- `HeroWorkspace.astro` and `PresentBand.astro` draw the app by hand. When
  the app's look changes (the rebrand landing, a new control in the mark
  row), these drawings go stale, the same way screenshots do. A reviewer
  should compare them to the app at each release that touches the workspace.
- `DownloadButton` is on 11 pages. Any change to its variants needs the 390
  iPhone check on a guide page as well as the homepage.
- The guide pages still use the old teal product screenshots
  (`src/assets/screenshots/`). Replace them with captures of the rebranded app
  once it ships; that is a separate change.
- `guides.ts` now carries `group`. A new guide must pick one; `'compare'`
  entries also need `short`.
- Deferred: the PRODUCTION finish items not fixed here (lockup size threshold,
  soft footage, 2x captures), and the open owner calls listed under each stage.

## Plan review

Blind review 2026-11-28, approve with fixes. Applied: shots saved per stage
as `<stage>-<page>-<width>-<before|after>.png` for the orchestrator to publish
to `pr-assets`; mark plus one-line name below 200px (PRODUCTION.md:35) in
Stages 2 and 3; Intel link kept in every variant; `npm run check:contrast` in
Stages 2 and 3, quoted in Stage 4; the Step 3.3 radius grep allows
`rounded-full`; `favicon.svg` is the full mark; nav and hero switch at `sm`;
`RELEASES_URL` exported from `fallback.ts`; `warm-950` for the video well;
`Intl.ListFormat`; asset URLs on "Also for"; `trackDownload` on every
download link; unused icon and props removed; `h3` features under an `h2`;
ink-rule tokens; `.kc` scoped; no layout shift from the SSR fallback; Plex
Mono checked before the social image is captured; footage in the LICENSE and
README clause; `public/images/icon.png` deleted; line references fixed. Owner
decisions recorded: total 4:12, Layout presets item, live video-files answer,
text-colour focus ring, Android treated as a phone.
