# Survey Report 1: Architecture, Semantic HTML, Accessibility & Test Infrastructure

**Executive Summary:** `mattdoes-site` is a zero-framework Node.js static site generator (~10.9k LOC across 41 core source/script files, 5 public HTML routes) with strong structural hygiene (`html-validate`, `axe-core`, token contrast tests, CSP, asset budgets) — yet it harbors **high-impact WCAG Level A/AA accessibility and keyboard-UX defects** missed by its automated gates: **6 invisible 1.00:1 focus outlines** across dark and flip polarities, a **WCAG 2.1.4 single-character key shortcut hijack** on Home (`static/hero.js:804-809`), a **WCAG 2.1.1 keyboard-inaccessible interactive canvas** and inverted **`aria-pressed` + `aria-label` toggle** on `/unshared/birds1/`, ambiguous toggle semantics and missing live announcements on `/watching/`, and veiled/clipped focus states on `/watching/` and `/unshared/`. Fixing these fits cleanly into **1–2 focused milestones** (respecting `AGENTS.md`'s one-concern-per-PR rule and tight asset/token/test contracts).

---

## 1. Observation

### 1.1 Repository, Environment & Architecture Overview

- **Git state** (`git status`, `git branch -a`, `git log -n 5 --oneline`):
  - Branch: `main`, clean working tree relative to `origin/main` (only untracked `.agents/`).
  - Latest commits: `1c2549c` ("Set the other pages in the home page's mono and match the footer marks (#247)"), `770f0cb` ("Stop the phone pull flicker on the home ether and make the ASCII unselectable (#246)"), `45a3cf7` ("Draw Letterboxd stars as pink and violet ASCII with a pixel-crushed half (#245)"), `936461f` ("Animate the ether as a star domain (#244)").
- **Runtime environment** (`node -v`, `npm -v`, `.nvmrc`, `ls -la`):
  - Node `v22.23.5` (matches `.nvmrc` = `22`), npm `12.2.2`.
  - **`node_modules/` is NOT yet installed** in the sandbox (`npm run test:fast` ran 50 subtests: 45 passed pure-Node tests, 5 failed with `ERR_MODULE_NOT_FOUND` for `jsdom`/`culori`). Implementing/verifying agents will need `npm ci` (and Playwright Chromium for `npm run test:visual`).
- **Build system & dependencies** (`package.json:1-43`, `build.js:1-46`, `lib/emit/index.js:1-127`, `lib/emit/assets.js:1-296`, `lib/publish-unshared.js:1-84`):
  - Native ESM (`"type": "module"`), Node `>=20`, zero web frameworks or bundlers (strictly enforced by `lib/repo-rules.js:12-20,61-72`).
  - Only runtime dependency: `sharp`. Dev dependencies: `typescript`, `lightningcss`, `terser`, `html-validate`, `jsdom`, `axe-core`, `@axe-core/playwright`, `playwright`, `culori`.
  - Pipeline: `build.js` → `fetchWatches` + `fetchFilmCount` (`lib/watches.js`) → `mirrorPosters` (`lib/posters.js`) → `emit()` (`lib/emit/index.js`).
  - `emit()` copies `static/`, strips `/* frequency-key */` from `station.js` while `SECRET_PATHS` is empty, minifies + 8-char SHA-256 content-hashes all `static/*.{css,js}` (inlining static tokens from `site/tokens.css` via `lib/design-tokens.js:121-153`), writes Early Hints + CSP + exact immutable cache rules into `dist/_headers`, renders HTML strings from `site/render.js`, publishes `concepts/` into `dist/unshared/` via `lib/publish-unshared.js`, and writes `sitemap.xml` + `robots.txt`.
  - Hosting: Cloudflare Pages (`bash scripts/pages-prebuild.sh && npm run build`) + one cron Worker (`workers/rebuild/src/index.js`).
- **Complete Inventory & Source Scale** (`git ls-files` = 257 tracked files total: 144 committed Suno cover variants under `concepts/suno/covers/` + 113 code/config/test/fixture files; ~10,886 LOC across 41 core source/script files):
  - **Entry & Config:** `build.js` (45 L), `site.config.js` (30 L), `package.json` (43 L), `asset-budget.json` (12 L), `.htmlvalidate.json` (11 L), `playwright.config.js` (43 L), `site/tsconfig.json` (13 L), `AGENTS.md`, `README.md`.
  - **Site Rendering & Tokens (`site/`):** `site/render.js` (609 L), `site/verbs.ts` (170 L), `site/tokens.css` (192 L), `site/social-icons.js` (21 L).
  - **Static Assets (`static/`):** `station.css` (1,519 L), `station.js` (239 L), `hero.css` (344 L), `hero.js` (918 L), `ether.css` (144 L), `ether.js` (358 L), `poster-prefs.js` (361 L), `favicon.svg` (5 L), `_headers`, `_redirects`, `fonts/Anton-latin.woff2`.
  - **Unshared Hub & Concepts (`concepts/`):** `concepts/hub.js` (58 L), `concepts/hub.css` (491 L), `concepts/entries.js` (15 L), `concepts/flock-model.js` (833 L), `concepts/birds1/index.html` (34 L), `concepts/birds1/birds1.css` (318 L), `concepts/birds1/birds1.js` (1,367 L), `concepts/suno/songs.json` (24 public songs), `concepts/suno/covers/` (144 AVIF/WebP/JPG files).
  - **Build/Check Libraries (`lib/`):** `lib/emit/{index,assets,csp,feeds}.js` (530 L), `lib/design-tokens.js` (357 L), `lib/posters.js` (382 L), `lib/watches.js` (231 L), `lib/suno-songs.js` (230 L), `lib/letterboxd.js` (221 L), `lib/repo-rules.js` (162 L), `lib/publish-unshared.js` (83 L), `lib/cover-encode.js` (79 L), `lib/csp-policy.js` (77 L), `lib/asset-budget.js` (72 L), `lib/safe-url.js` (49 L).
  - **Scripts (`scripts/`):** `check-asset-budget.js`, `check-design-tokens.js`, `deploy-workers.js`, `pages-prebuild.sh`, `suno-sync.js`, `visual-preflight.js`, `visual-serve.js`, `wrangler-bin.js`.
  - **Tests (`test/`):** 27 Node test files (`test/*.test.js`), 3 Playwright specs (`test/visual/{axe,pages,scale}.spec.js`), plus `test/helpers/` and `test/fixtures/`.
  - **Workers (`workers/`):** `workers/rebuild/src/index.js`, `workers/lib/transport.js`, `workers/rebuild/wrangler.toml`.

- **`package.json` Scripts (`package.json:7-24`)**:
  - `typecheck`: `tsc -p site/tsconfig.json --noEmit`
  - `build` / `build:offline`: runs `build.js` (`LETTERBOXD_OFFLINE=1` skips network fetches)
  - `lint`: `html-validate "dist/**/*.html"` (uses `html-validate:recommended`, `.htmlvalidate.json:1-10`)
  - `check:assets`: `node scripts/check-asset-budget.js` (enforces `asset-budget.json`: `station <= 29.5 KB`, `hero <= 19 KB`, `ether <= 6 KB`, `totalJsKb <= 34 KB`, `totalCssKb <= 35 KB`)
  - `check:tokens`: `node scripts/check-design-tokens.js` (zero raw colors/fonts/font-sizes/radii/unknown tokens in `static/` and `site/`, plus `concepts/` checked in `test/publish-unshared.test.js:130-138`)
  - `test:fast`: runs 14 build-free unit test files
  - `test:all`: runs all `test/**/*.test.js`
  - `check`: `typecheck && build:offline && lint && check:assets && check:tokens && test:all` (mirrors CI `build-and-test` job; verified by `test/repo-rules.test.js:57-65`)
  - `test:visual`: `node scripts/visual-preflight.js && playwright test -c playwright.config.js` (runs desktop `1280×800` + phone `390×844` in Chromium against `scripts/visual-serve.js` fixture build)

---

### 1.2 Pages, Templates & Document Structure Audit

Every built HTML route (verified via `lib/emit/index.js:91-108` and `test/verbs.test.js:153-163`):

| Route | Renderer / Source | Polarity (`body[data-polarity]`) | `<html lang>` & Viewport | `<title>` | Favicon | Landmarks | Heading Hierarchy | Skip Link |
|---|---|---|---|---|---|---|---|---|
| `/` | `site/render.js:300-331` (`shell`) | `field` (`#000` bg, `#fff` ink, `#f7c8d8` focus) | `lang="en"`, `width=device-width, initial-scale=1, viewport-fit=cover` | `mattdoes.online` | `/favicon.svg` | `<main#main>`, `<nav aria-label="verbs">`, `<footer.site-footer>`, `<nav aria-label="socials">` | `h1.hero-word` ("matt does") → `h2.home-suno-sign` ("unshared" inside `<ol>`) | `a.skip-link[href="#main"]` |
| `/watching/` | `site/render.js:504-531` (`shell`) | `ether` (`#000` bg, `#f1eef8` ink, `#a99bff` focus) | `lang="en"`, `viewport-fit=cover` | `matt does letterboxd · mattdoes.online` | `/favicon.svg` | `<main#main>`, `<dialog#scene>`, `<footer.site-footer>`, `<nav aria-label="socials">` | `h1.sign` ("matt does letterboxd") → `h2#scene-title` (inside closed/hidden dialog) | `a.skip-link[href="#main"]` |
| `/unshared/` | `concepts/hub.js:19-58` | `ether` (`#000` bg, `#f1eef8` ink, `#a99bff` focus) | `lang="en"`, `viewport-fit=cover` | `unshared does suno` | **MISSING** | `<main#main>`, `<nav aria-label="unshared">` (no `<footer>` by design: `test/socials.test.js:55`) | `h1.sign` ("unshared does suno") only (no `h2` for covers/tracks) | `a.skip-link[href="#main"]` |
| `/unshared/birds1/` | `concepts/birds1/index.html:1-35` | `flip` (`#f7c8d8` bg, `#000` ink, `#000` focus) | `lang="en"`, `viewport-fit=cover` | `birds1 · mattdoes.online` | **MISSING** | `<main#main>` only (no `<header>`, `<nav>`, or `<footer>`) | `h1.sign` ("birds1") | `a.skip-link[href="#main"]` |
| `/404.html` | `site/render.js:592-604` (`shell`) | `field` (`#000` bg) | `lang="en"`, `viewport-fit=cover` | `not found · mattdoes.online` | `/favicon.svg` | `<main#main>`, `<footer.site-footer>`, `<nav aria-label="socials">` | `h1.sign` ("not found") | `a.skip-link[href="#main"]` |
| `/frequency/` *(offline)* | `site/render.js:574-586` (`SECRET_PATHS = []`) | `field` (`#000` bg) | `lang="en"`, `viewport-fit=cover` | `mattdoes.online` | `/favicon.svg` | `<main#main>`, `<footer.site-footer>`, `<nav aria-label="socials">` | **NO `<h1>`** (only `<p class="prize-line">`) | `a.skip-link[href="#main"]` |

**Note on `main#main`:** None of the templates put `tabindex="-1"` on `<main id="main">` (`site/render.js:235`, `concepts/hub.js:45`, `concepts/birds1/index.html:17`).

---

### 1.3 Accessibility & Semantic HTML Findings (Exact File Paths & Line Numbers)

#### A. Focus Visibility Failures (WCAG 2.4.7 Focus Visible — Level AA, WCAG 1.4.11 Non-text Contrast — Level AA)

Pure WCAG contrast calculations on `site/tokens.css` confirm every text token on `#000000` clears AA (`--dim` 6.96:1, `--violet` 8.82:1, `--pink` 14.21:1, `--mint` 16.92:1, `--bone` 18.33:1, `--white` 21.00:1), and `#000000` on `--pink` is 14.21:1. **However, 6 CSS focus rules set an outline matching the surrounding page background (1.00:1 contrast — completely invisible)**, plus 2 additional focus-indicator bugs:

1. **`.skip-link:focus` invisible black-on-black ring on all dark pages:**
   - `static/station.css:76-80`: `.skip-link:focus { transform: none; outline: var(--outline-black); outline-offset: var(--outline-offset); }`
   - `concepts/hub.css:77-81`: identical `outline: var(--outline-black)`.
   - On `/`, `/watching/`, `/unshared/`, and `/404.html`, the page background is `#000000`, so a `3px solid #000000` ring offset 3px outward is **1.00:1 (invisible)**.
2. **`.socials a:focus-visible` invisible black-on-black ring:**
   - `static/station.css:1021-1026`: `.socials a:focus-visible { background: var(--pink); color: var(--black); outline-color: var(--black); }`
   - On `/`, `/watching/`, `/404.html` (`--field: #000000`), the 3px offset outline sits on `#000000` → **1.00:1 (invisible)** (only the inverted fill shows, no visible focus ring outside the box).
3. **`.scene-close:focus-visible` invisible black-on-black ring:**
   - `static/station.css:867-872` (and `static/ether.css:119-123` inherits `outline-color: var(--black)`): inside `.scene` (`background: var(--black)`), the 3px offset black outline is **1.00:1 (invisible)**.
4. **`body[data-polarity="ether"] .verb:focus-visible` invisible black-on-black ring:**
   - `concepts/hub.css:447-453`: `background: var(--mint); color: var(--black); outline-color: var(--black);` on `#000000` body → **1.00:1 (invisible)**. (Same bug on base `.verb:focus-visible` in `static/station.css:408-413,1123-1128`, though overridden on Home by `static/hero.css:196`.)
5. **`.play[aria-pressed="true"]:focus-visible` invisible pink-on-pink ring on `birds1`:**
   - `concepts/birds1/birds1.css:222-224`: `outline-color: var(--pink);` on `body[data-polarity="flip"]` whose `--field` is `--pink` (`#f7c8d8`) → **1.00:1 (invisible)**.
6. **Home spell `<input>` suppresses its focus outline entirely:**
   - `static/hero.css:257-260`: `.hero .spell input:focus, .hero .spell input:focus-visible { outline: var(--outline-none); }`.
   - The only focus change besides the thin caret is `.hero .spell:focus-within .spell-sign { color: var(--pink); }` (`static/hero.css:266-268`), shifting a single `>` character from `--bone` (`#f1eef8`) to `--pink` (`#f7c8d8`) — a **1.29:1** color-only difference (fails WCAG 2.4.7 & 1.4.11; note `test/home-ether.test.js:65` asserts no `outline: var(--outline-focus)` on `.spell:focus-within`, so an accessible non-box terminal focus cue such as a high-contrast `border-bottom` / `box-shadow` or pink underline on `.spell:focus-within` is needed, or that test intentionally updated).
7. **`/unshared/` `.album-tile:focus-visible` occluded by adjacent grid tiles:**
   - `concepts/hub.css:115-131`: `.album-grid` has zero gap and `.album-tile` has `position: relative; background: var(--black); overflow: hidden;` with **no `z-index` elevation on `:focus-visible`**. Subsequent tiles in DOM order paint over the right and bottom edges of the focused tile's `outline-offset: 3px` ring.
8. **Veiled items (`ether.js`) can be invisible while keyboard-focused:**
   - `static/ether.js:21-39` adds `.ether-veil { opacity: 0; filter: blur(0.4em) grayscale(1); transform: translateY(0.5em); }` (`static/ether.css:128-132`, `concepts/hub.css:458-462`) and un-veils via `IntersectionObserver` with `rootMargin: '0px 0px -4% 0px'`.
   - If a keyboard user tabs to a link/card scrolled into the bottom 4% band (or toggles `prefers-reduced-motion: reduce` on after page load — `ether.js:349` only redraws the canvas and neither `ether.css` nor `hub.css` resets `.ether-veil` under `@media (prefers-reduced-motion: reduce)`), the focused element remains **`opacity: 0`**.

#### B. Keyboard Accessibility Violations (WCAG 2.1.1 Keyboard & 2.1.4 Character Key Shortcuts — Level A)

9. **Global single-character key hijack on Home (WCAG 2.1.4 Level A violation):**
   - `static/hero.js:804-809`:
     ```js
     document.addEventListener('keydown', function (event) {
       if (event.key.length !== 1 || /[ /']/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
       var el = document.activeElement;
       if (el && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName)) return;
       if (hero.getBoundingClientRect().bottom > 0) input.focus({ preventScroll: true });
     });
     ```
   - Pressing ANY single printable key (except space, `/`, `'`) when focus is on `body` OR on an `<a>` link (skip link, verb links, movie preview link, social links) immediately steals focus into the spell `<input>` and types the character. This violates **WCAG 2.1.4** (single-character shortcut active without modifier/focus, cannot be turned off or remapped) and breaks screen-reader browse-mode single-letter navigation, speech-input dictation, and browser extensions.
10. **Interactive `<canvas id="field">` on `/unshared/birds1/` is mostly keyboard-inaccessible (WCAG 2.1.1 Level A violation) and lacks an ARIA role:**
    - `concepts/birds1/index.html:23`: `<canvas class="field" id="field" tabindex="0" aria-label="Flock in a cube, seen corner-on as a hexagon. Drag turns it on x and y, pinch or the wheel zooms, tap a bird to solo it. The cube repeats into the distance. One bird solos on its own."></canvas>`.
    - `concepts/birds1/birds1.js:1327-1333`: `keydown` ONLY handles `+`/`=` (zoom in) and `-`/`_` (zoom out).
    - Keyboard users **cannot** rotate yaw/pitch (no Arrow keys), **cannot** solo/cycle/clear a bird (no Enter/Space/Escape), **cannot** reset the camera (`0`/`Home`), and `+`/`-` zoom isn't even mentioned in the `aria-label`.
    - Furthermore, `<canvas tabindex="0" aria-label="...">` has **no explicit ARIA `role`** (`role="application"` or `role="img"` / `role="region"` with instructions), so `aria-label` is inconsistently exposed on a generic/canvas element.
11. **Film cards on `/watching/` are `<a href>` with `aria-haspopup="dialog"` that ignore `Space`:**
    - `site/render.js:392-396`: Films with a Letterboxd URL render `<a class="film-open" data-scene="..." aria-haspopup="dialog" aria-controls="scene" aria-expanded="false" href="...">`, while films without a URL render `<button type="button">`.
    - `static/station.js:180-187`: Click calls `event.preventDefault()` and opens `<dialog id="scene">`. Because it is an `<a>`, screen readers announce it as a **link** rather than a dialog trigger button, and pressing `Space` scrolls the page instead of opening the dialog (inconsistent with `<button>` cards). (Progressive enhancement tradeoff: keeping `href` allows Cmd/Ctrl-click and no-JS fallback to Letterboxd, which `test/visual/pages.spec.js:256-260` explicitly verifies; adding clear accessible wording or handling `role`/keyboard carefully without breaking Ctrl-click is essential.)
12. **Horizontal `.feed` strip on `/watching/` (`< 1024px` in `across` mode) hides scrollbars with no pointer/keyboard scroll controls:**
    - `static/station.css:723-732`: `overflow-x: auto; scrollbar-width: none;` and `::-webkit-scrollbar { display: none; }`. Mouse users on windows `< 1024px` (e.g., 640px/768px or 200% zoomed 1280px desktop!) without horizontal trackpads cannot see scroll position or drag a scrollbar.

#### C. ARIA Semantics, Screen Reader UX & Live Regions (WCAG 4.1.2 Name, Role, Value — Level A; 4.1.3 Status Messages — Level AA)

13. **`birds1` play/stop button mutates BOTH `aria-label` AND `aria-pressed` (inverted semantics):**
    - `concepts/birds1/index.html:26-28`: `<button type="button" class="play" id="play" aria-pressed="false" aria-label="play">`
    - `concepts/birds1/birds1.js:818-820`: on play, sets `aria-pressed="true"` **AND** `aria-label="stop"`.
    - Screen readers announce **"stop, toggle button, pressed"** while audio is *playing* — contradicting itself. Standard ARIA requires either a static label with `aria-pressed` (e.g. `"play"` or `"sound"`) OR a dynamic label (`"play"` / `"stop"`) *without* `aria-pressed`.
    - Also on `birds1`: `#volume` (`concepts/birds1/index.html:29`) lacks `aria-valuetext` (e.g. `"35%"`) and has no visible readout; no `aria-live="polite"` region announces audio play/stop or bird solo state changes.
14. **`/watching/` poster & layout toggle switches are ambiguous to screen readers and drop live announcements:**
    - `site/render.js:464-466`:
      - `<button ... data-posters-toggle aria-pressed="true" aria-controls="feed" aria-label="posters on off">`
      - `<button ... data-axis-toggle aria-pressed="false" aria-controls="feed" aria-label="layout across down">`
    - Listening via AT: `"layout across down, toggle button, not pressed"` gives **zero indication** whether `not pressed` means `across` or `down`.
    - `static/poster-prefs.js:316-318`: Toggling `posters` on/off **never calls `announce(...)`** (only `axisBtn` at line 313 and `commitDown()` at line 200 announce via `.layout-live`), even though turning posters off ALSO forces layout to `down` and sets `aria-disabled="true"` on the layout button!
    - Also `site/tokens.css:46`: `--type-setting: clamp(0.5625rem, 0.05rem + 1.95vw, 1.2rem);` renders at **9px** on 360–390px phones — very small legibility for interactive controls (though height/ratio tests pin `--type-setting` and `controlsH/numH` ratio: `test/poster-controls.test.js:76`, `test/visual/scale.spec.js:95-98`).
15. **Home `<nav>` heading hierarchy & verb accessible name inconsistency:**
    - `site/render.js:308` renders `<a class="verb" href="/watching/"><span class="verb-prefix"><span>matt does </span></span><span class="verb-label">letterboxd</span></a>`, while `static/hero.css:171-173` sets `.hero .verb-prefix { display: none; }`. Thus visually and in the browser accessibility tree it reads `"letterboxd"` (with `::before` `"> invoke "` hidden via `/ ""`), even though `test/verbs.test.js:42` checks DOM `textContent === 'matt does letterboxd'`.
    - `lib/suno-songs.js:226-230` wraps `unshared` in `<h2 class="home-suno-sign"><a href="/unshared/">unshared</a></h2>` inside `<nav aria-label="verbs"><ol class="verbs">`, while `letterboxd` is a plain `<a>` — producing an asymmetric heading outline inside a navigation list.
16. **Home summoning delay & cryptic live-region output (`static/hero.js:732-780`):**
    - Clicking a verb link (`hero.js:735-741`) intercepts navigation for **`1900ms`** (`SUMMON = 1900`) to play the summoning animation, with **no `aria-busy` or live announcement** ("opening letterboxd..."), and silently drops clicks on any other link while `mode === 'summon'`.
    - `hero.js:771-780`: `.spell-out[aria-live="polite"]` injects raw ASCII/Unicode symbols (`✗ refused  {7/3}  <- ...`, `✓ bound`, `~ unstable`, `. . .`), which screen readers verbalize noisily ("ballot x", "left brace", "less than dash").
    - `hero.js:755,761`: Spell input has `placeholder="_"` and `aria-label="invoke"` — minimal context for screen-reader users encountering a text field inside `<nav aria-label="verbs"><ol class="verbs">`.
17. **Modal `<dialog id="scene">` lifecycle & labeling gaps (`site/render.js:410-430`, `static/station.js:80-222`):**
    - `site/render.js:417` sets `closedby="any"`, yet `static/station.js` binds `cancel` (`line 206`) and backdrop `pointerdown`/`pointerup` (`lines 194-204`), **never listening to the native `close` event**. If closed via browser/AT native close without hitting `cancel`, `dialog.hidden`, `aria-expanded`, and focus restoration (`restoreEl.focus()`) are skipped.
    - `static/station.js:129-130`: `dialog.setAttribute('aria-describedby', 'scene-review')` causes screen readers to auto-read potentially multi-sentence reviews immediately upon modal entry before users navigate to them.
    - `site/render.js:415` & `static/station.js:90-96`: `<a id="scene-link">letterboxd</a>` has generic link text without film context (e.g., `aria-label="view {title} on letterboxd"` or visible context).
18. **`/unshared/` duplicate link wall & missing section structure (`concepts/hub.js:46-54`, `lib/suno-songs.js:208-219`):**
    - Renders all 24 Suno songs **twice back-to-back**: 24 `<a class="album-tile">` cover links inside a plain `<div class="album-grid">` (no list semantics, no hover/focus title tooltip/caption), followed by 24 identical `<ol class="tracks"><li>...<a>` links — **48 consecutive links** to tab through before reaching `<nav aria-label="unshared">` (`birds1`), with no `<h2>` landmarks/headings separating songs from experiments. (Note: `test/unshared.test.js:69-86` and `test/visual/pages.spec.js:12-25` explicitly assert 24 `.album-tile` links, 24 `.tracks a` links, and zero `.album-cap` elements.)
19. **Discoverability / UX of `h1.sign` back-to-home links and `/404.html`:**
    - `static/station.css:100-103`, `concepts/hub.css:110-112`, `concepts/birds1/birds1.css:149-152`: `.sign a` has `text-decoration: none` and **no `:hover` feedback** on `/watching/`, `/unshared/`, `/unshared/birds1/`, or `/404.html`. On `/404.html`, `<h1 class="sign"><a href="/">not found</a></h1>` is the *only* navigation back to the site (besides external socials) with zero visual hint that it is clickable!
    - Also `/unshared/` (`concepts/hub.js:31-42`) and `/unshared/birds1/` (`concepts/birds1/index.html:3-14`) omit `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`.
20. **Images, posters, SVGs & missing data handling:**
    - **Done well:** Social `<svg>` marks have `aria-hidden="true"` (`site/social-icons.js:20`); decorative `<canvas>` bands and `.hero-below` / `.hero-log` / `.verb-kicker` / `.wave` / `.song-wave` / `.pull-hint` all properly set `aria-hidden="true"`; `.stars` uses `role="img" aria-label="X out of 5 stars"` (`site/render.js:69`); `/watching/` strip posters use `alt=""` inside links whose accessible name is the adjacent title + stars (`site/render.js:384`), avoiding redundant announcement; `/unshared/` cover tiles use `alt="{song.title}"` (`lib/suno-songs.js:173`) since they are image-only links; missing watches/filmCount/posters are cleanly omitted (`AGENTS.md` compliant).
    - **No-JS poster degradation observation:** `site/render.js:384` emits `<img data-src="..." alt="">` with NO `src` attribute (by design for `poster-prefs.js` bandwidth saving: `test/media.test.js:46` & `test/poster-controls.test.js:341`), meaning without JS `/watching/` shows empty black poster boxes.
    - **Scroll-lock / Reflow risk on `birds1`:** `concepts/birds1/birds1.css:29-31` sets `body { height: 100vh; height: 100dvh; overflow: hidden; }`. At extreme text zoom (200%) on short landscape screens (e.g., `640×360`), `overflow: hidden` can clip `.bar` or collapse `.stage` below usable height (currently `scale.spec.js` only tests `height: 800`).

---

### 1.4 Constraints, Existing Rules & Test Infrastructure Audit

Every automated check in `npm run check` and `npm run test:visual` (and constraints that downstream fix PRs MUST respect or intentionally update):

| Gate / File | What It Enforces | Key Constraints / Pinned Assertions |
|---|---|---|
| `AGENTS.md` | Judgment rules | Confirm on Pages preview; run `test:visual` for markup/CSS/tokens/JS; never invent data; Home is the ether (glyphs on black, no explanation/flavor text/numbering/unfold or wipe animation, stable hover hit areas, clean phone layout); comments only for quirks/CSP/spec/security; one concern per PR, do not merge. |
| `lib/repo-rules.js` + `test/repo-rules.test.js` | Repo invariants | Only `sharp` in `dependencies`; no bundlers; no stored audio; **no new `.md` files** outside `AGENTS.md`/`README.md` (`ALLOWED_MARKDOWN`); no negative-offset positioned `::before`/`::after` hit-area hacks; `test:fast` build-free; `npm run check` mirrors CI. |
| `lib/design-tokens.js` + `test/design-tokens.test.js` | Token discipline | Zero raw hex/rgb/named colors, font-families, font-sizes, border-radius, `env()`, or unknown `var(--*)` in `site/`, `static/`, `concepts/`. Any new color/size/outline token must be added to `site/tokens.css`. |
| `asset-budget.json` + `scripts/check-asset-budget.js` | Byte budgets | Minified `station <= 29.5 KB`, `hero <= 19 KB`, `ether <= 6 KB`, `totalJsKb <= 34 KB`, `totalCssKb <= 35 KB`. Changes must stay lean! |
| `.htmlvalidate.json` (`npm run lint`) | HTML validity | `html-validate:recommended` on all `dist/**/*.html`. |
| `test/built-pages.test.js` | Security & links | Zero inline scripts, zero `on*` handlers, **zero `style="..."` inline attributes** (`line 33`), `rel="noopener"` on external links, zero broken internal links/anchors. |
| `test/accessibility.test.js` | Static a11y (JSDOM) | `axe-core` WCAG 2.0/2.1/2.2 A/AA (with `color-contrast` disabled) on every built HTML file + skip link (`a.skip-link[href="#main"]`), single `main#main`, description, canonical. |
| `test/contrast.test.js` | Token contrast | `culori` `wcagContrast` on `--field`/`--ink`/`--focus`/`--mint`/`--violet`/`--bone`/`--dim`. **GAP:** Does NOT check component `:focus-visible` outline colors against their actual containing backgrounds! |
| `test/visual/axe.spec.js` | Browser axe (Playwright) | Runs `@axe-core/playwright` on `/`, `/watching/`, `/unshared/`, `/unshared/birds1/`, `/404.html`, `/watching/` (posters off) in desktop + phone. **GAPS:** (1) Filters to `serious \|\| critical` only — **drops moderate/minor violations** (`lines 28-30`); (2) Never scans open `<dialog#scene>` (`is-review` / `is-still`) or `layout: down`; (3) Runs only under `reducedMotion: 'reduce'`. |
| `test/visual/scale.spec.js` | Reflow & target size | Zero horizontal overflow at widths `[320, 390, 640, 768, 1024, 1280, 1440, 1920]` + 200% text (`font-size: 32px`) at 320 & 1280; no zoom lock; `text-size-adjust: 100%`; poster settings height/hit-target bounds (`controlsH/numH` 0.4–0.62, hit >= 44px phone / 24px desktop). **GAP:** Fixed `height: 800` only (misses short landscape reflow). |
| `test/poster-controls.test.js` & `test/visual/pages.spec.js` | Watching & Unshared contracts | Hard-pins `aria-label="posters on off"` & `"layout across down"`, `.scene-title` clipped in `is-still`, `--type-setting` exact clamp string, Ctrl-click on `.film-open`, 24 `.album-tile` + 24 `.tracks a`, zero `.album-cap`. |
| `test/home-ether.test.js` & `test/verbs.test.js` & `test/socials.test.js` | Home & identity contracts | Hard-pins `a.verb` textContent `'matt does letterboxd'`, no `outline: var(--outline-focus)` on `.spell:focus-within`, no `footer.site-footer` on `unshared/`, exact social `aria-label` list, no `<p>`/`<h2-h6>` immediately after `h1.sign`. |

---

## 2. Logic Chain

1. **Why invisible focus rings escaped CI:** `test/contrast.test.js:55-56,69` only validates the abstract `--focus` token against `--field` in `site/tokens.css`, while `test/accessibility.test.js` disables contrast and `test/visual/axe.spec.js` never focuses elements during its scan. Consequently, component-level overrides (`outline-color: var(--black)` on dark pages in `station.css:78,871,1025`, `hub.css:79,452`, and `outline-color: var(--pink)` on the pink flip page in `birds1.css:223`) silently dropped focus ring contrast to **1.00:1** without failing any check.
2. **Why keyboard & ARIA regressions escaped CI:** Automated `axe-core` cannot detect behavioral WCAG 2.1.1 / 2.1.4 failures (`hero.js:804-809` global printable-key hijacking; `birds1.js:1327-1333` missing arrow-key rotation / solo controls on canvas), inverted `aria-pressed` + swapped `aria-label` semantics (`birds1.js:818-833`), missing live-region updates (`poster-prefs.js:316-318`), or IntersectionObserver veil hiding focused elements (`ether.js:21-39`).
3. **Why new rules must land as automated tests/checks:** Per `AGENTS.md` ("A new rule belongs in a check, not in a new doc") and `lib/repo-rules.js:82-93`, encoding focus-ring contrast assertions, keyboard interaction tests (in `test/visual/pages.spec.js` and unit tests), full-impact axe checks (including open modal dialogs), and `birds1` ARIA/keyboard checks directly in `test/` prevents regressions permanently without violating repo rules.
4. **Why careful contract awareness is critical:** Several visual/aesthetic tests assert exact CSS regexes or DOM strings (`test/home-ether.test.js:65`, `test/poster-controls.test.js:59-60,76`, `test/verbs.test.js:105,242`, `test/socials.test.js:55,72-82`, `test/visual/pages.spec.js:240-245,319-321`). Each fix must either stay cleanly compatible with intentional design contracts (e.g., keeping `unshared/` footer-free, keeping Home minimal ether with zero explanatory prose) or explicitly update obsolete test assertions when improving an accessibility anti-pattern (e.g., poster toggle labels/live announcements, focus ring colors).

---

## 3. Caveats

- **Dependencies not installed in current sandbox:** `node_modules/` is absent, so `npm run check` (`html-validate`, `jsdom`-based tests, `culori`, `lightningcss`) and `npm run test:visual` (Playwright + Chromium) were not executed live during this read-only survey. All findings were verified directly from source code and exact WCAG luminance math.
- **No live Pages preview inspected:** Per `AGENTS.md`, visual & user-visible behavior must also be confirmed on a rendered build/Pages preview (especially with live Letterboxd posters, not fixtures alone) during verification.
- **Visual/UX aesthetics & CSS layout specifics:** Survey Explorer 2 may cover visual design, responsive ergonomics, performance, and motion polish in greater depth; any overlap should be reconciled by the orchestrator.
- **`/frequency/` route:** Currently unpublished (`SECRET_PATHS = []`), so its missing `<h1>` does not affect production builds today, though fixing `renderFrequency` is trivial if ever re-enabled.

---

## 4. Conclusion & Prioritized Fix Strategy

### Prioritized Recommendations (File-by-File, Line-by-Line)

#### Priority P0 — WCAG Level A / AA Blockers (Must Fix)

1. **Fix all 6 invisible 1.00:1 focus outlines & spell-input focus indicator (WCAG 2.4.7, 1.4.11):**
   - `static/station.css:76-80` (`.skip-link:focus`): Replace `outline: var(--outline-black)` with `outline: var(--outline-focus)` (pink on `field`, violet on `ether`, black on `flip` — clears >= 8.8:1 on every polarity!).
   - `static/station.css:1021-1026` (`.socials a:focus-visible`): Change `outline-color: var(--black)` → `outline-color: var(--focus)` (or remove override so `:focus-visible` uses `--focus`, which is pink on `field` and violet on `ether`, while `body[data-polarity="flip"] .socials a:focus-visible` at line 1036 should use `var(--black)` instead of `var(--pink)` on pink!).
   - `static/station.css:867-872` (`.scene-close:focus-visible`): Change `outline-color: var(--black)` → `outline-color: var(--focus)` (pink on black `.scene`, or `--mint` on `ether` in `static/ether.css:119-123` — 16.92:1 on black!).
   - `static/station.css:408-413,1123-1128` (`.verb:focus-visible`): Change `outline-color: var(--black)` → `outline-color: var(--focus)` (and on `flip` at line 419, `var(--black)` instead of `var(--pink)`).
   - `concepts/hub.css:77-81` (`.skip-link:focus`) & `concepts/hub.css:447-453` (`body[data-polarity="ether"] .verb:focus-visible`): Change `outline-color: var(--black)` / `outline: var(--outline-black)` → `var(--focus)` (`#a99bff` violet, 8.82:1 on black) or `var(--mint)` (16.92:1 on black).
   - `concepts/birds1/birds1.css:222-224` (`.play[aria-pressed="true"]:focus-visible`): Change `outline-color: var(--pink)` → `outline-color: var(--black)` (14.21:1 against pink body field!).
   - `concepts/hub.css:121-131` (`.album-tile:focus-visible`): Add `z-index: 1;` (and consider `outline-offset: -3px` or `z-index: 2` so adjacent zero-gap cover tiles never paint over the focus ring).
   - `static/hero.css:257-268` (`.hero .spell input` focus): Provide a clear >= 3:1 focus indicator while keeping the terminal line aesthetic (no box): e.g., underline `.hero .spell:focus-within` with `border-bottom: 2px solid var(--pink)` (using token `--line-strong` or a token border) so keyboard focus on the spell input is unmistakable (respects `test/home-ether.test.js:65` which only forbids `outline: var(--outline-focus)` on `.spell:focus-within`).
   - *Acceptance criteria:* Every interactive control on all 5 routes has a computed `:focus-visible` indicator with >= 3:1 contrast against its actual adjacent background, unobstructed by siblings.

2. **Remove / gate WCAG 2.1.4 single-character key hijacking on Home (`static/hero.js:804-809`):**
   - Stop hijacking arbitrary single printable keys when `document.activeElement` is an `<a>` or `body`! Instead, either:
     - Remove the global single-key auto-focus completely (users can Tab to or click the visible `> _` prompt directly), **or**
     - Require an explicit non-conflicting shortcut or only focus when clicking the prompt (note: even `/` is Firefox Quick Find, so removing global printable-key capture altogether is cleanest and 100% WCAG 2.1.4 compliant).
   - *Acceptance criteria:* Pressing `a`–`z` or `0`–`9` when focus is on `body` or any `<a>` on `/` does not steal focus into `.spell input`.

3. **Make `/unshared/birds1/` fully keyboard-accessible & fix inverted play/stop ARIA (`concepts/birds1/index.html:23-30`, `concepts/birds1/birds1.js:818-834,1327-1339`):**
   - Canvas (`index.html:23`): Add `role="application"` (or `role="region"` with `aria-roledescription="interactive 3D flock"`), update `aria-label` to document keyboard controls clearly ("Arrow keys turn it, + and - zoom, Enter or Space solos or cycles a bird, Escape clears solo, 0 resets view").
   - `birds1.js:1327-1333`: Implement keyboard handlers on `#field`:
     - `ArrowLeft` / `ArrowRight`: adjust `view.yaw`
     - `ArrowUp` / `ArrowDown`: adjust `view.pitch` (clamped to `±PITCH_MAX`)
     - `Enter` / `Space`: cycle/solo a bird (e.g., `applyFocus(view.focus == null ? 0 : (view.focus + 1) % birds.length)`)
     - `Escape`: clear solo (`applyFocus(null)`)
     - `0` / `Home`: reset `yaw`, `pitch`, `zoom`
   - Play button (`index.html:26-28`, `birds1.js:818-834`): Keep static `aria-label="play"` (or `"sound"`) with `aria-pressed="false"` / `"true"` **OR** drop `aria-pressed` if swapping `aria-label="play"` / `"stop"` (recommended: keep `aria-pressed` for the visual toggle styling `.play[aria-pressed="true"]` in `birds1.css:209-224`, and keep `aria-label="play"` static — or use `data-playing` for CSS and swap `aria-label="play"`/`"stop"` without `aria-pressed` so visible label matches accessible name per WCAG 2.5.3!). **Best WCAG 2.5.3 + 4.1.2 solution:** Use `data-playing="true"` for CSS visual state, remove `aria-pressed`, and keep `aria-label` synced to visible text (`"play"` when stopped, `"stop"` when playing)!
   - Volume slider (`index.html:29`, `birds1.js:1336-1339`): Set `aria-valuetext="35%"` initially and update on `input`. Add an `sr-only` `<p class="status" aria-live="polite"></p>` announcing play/stop and bird solo changes.
   - `birds1.css:29-31`: Change `height: 100dvh; overflow: hidden;` to `min-height: 100dvh; overflow-y: auto;` (with `.stage { min-height: 55vh; }`) or relax `overflow: hidden` on short/zoomed viewports so controls never clip at 200% zoom or landscape mobile.
   - *Acceptance criteria:* All flock interactions work via keyboard alone; play button never announces `"stop, toggle button, pressed"`; volume exposes percentage; controls never clip at `640×360` or 200% text zoom.

4. **Prevent `.ether-veil` from hiding keyboard-focused or reduced-motion elements (`static/ether.js:21-39`, `static/ether.css:128-137`, `concepts/hub.css:458-467`):**
   - Add CSS rules in `static/ether.css` and `concepts/hub.css`:
     - `.ether-veil:focus-within, .ether-veil:focus { opacity: 1; filter: none; transform: none; }`
     - `@media (prefers-reduced-motion: reduce) { .ether-veil { opacity: 1; filter: none; transform: none; } }`
   - In `static/ether.js`: add a `focusin` listener (or check in `motion.addEventListener('change')`) to strip `.ether-veil` when an element receives focus or reduced-motion turns on.
   - *Acceptance criteria:* Tabbing to any film card, cover tile, or song link immediately reveals it at `opacity: 1`.

#### Priority P1 — Screen-Reader UX, Dialog Robustness & Navigation Clarity

5. **Fix `/watching/` poster & layout toggle accessibility (`site/render.js:464-466`, `static/poster-prefs.js:141-155,301-319`):**
   - In `static/poster-prefs.js:316-318`: Announce poster toggle changes via `announce(...)` (e.g., `'posters off, layout down'` / `'posters on, layout ' + state.axis`).
   - Disambiguate `data-axis-toggle` (and `data-posters-toggle`) state for screen readers while respecting WCAG 2.5.3 Label in Name: e.g., dynamically set `aria-label` to `'posters on off, currently on'` / `'posters on off, currently off'` and `'layout across down, currently across'` / `'layout across down, currently down'` (starts with exact visible words for WCAG 2.5.3, removes `aria-pressed` ambiguity!), OR add `aria-description`. *(Requires updating pinned exact `aria-label` assertions in `test/poster-controls.test.js` and `test/visual/pages.spec.js`.)*
6. **Harden `<dialog id="scene">` lifecycle & keyboard semantics (`site/render.js:392-429`, `static/station.js:80-222`):**
   - Add a native `dialog.addEventListener('close', ...)` safeguard in `static/station.js` so `closedby="any"` or AT-driven closes always reset `dialog.hidden = true`, `setExpanded('')`, and restore focus to `restoreEl`.
   - Update `#scene-link` accessible name in `station.js:80-98` (`link.setAttribute('aria-label', title + ' on letterboxd')`) so screen-reader link lists distinguish it.
   - Consider whether `Space` should open the scene dialog on `.film-open` links OR keep pure link semantics (note `test/visual/pages.spec.js:256-260` verifies Ctrl+click opens Letterboxd; keeping `<a>` for progressive enhancement + adding `aria-haspopup="dialog"` is acceptable if clearly communicated, though removing `aria-expanded` on modal-dialog openers aligns better with WAI-ARIA APG).
   - Remove `aria-describedby="scene-review"` on `<dialog>` (or keep only for short reviews) so screen readers don't auto-read long reviews before users explore the dialog.
7. **Improve Home summoning & spell UX without breaking `AGENTS.md` ether ethos (`static/hero.js:732-780`, `lib/suno-songs.js:226-230`):**
   - Allow immediate navigation if user clicks a link a second time during the 1.9s summon (or reduce `SUMMON` duration for link clicks, e.g., ~500–700ms instead of 1900ms, and set `aria-busy="true"` + polite live announcement `'opening ' + wordOf(a)`).
   - Clean up `.spell-out` live-region announcements by putting `aria-hidden="true"` on decorative glyphs (`✗`, `✓`, `~`, `<-`, `{n/k}`) or writing readable text for SR (e.g., `refused`, `bound, omen: ...`, `unanswered`).
   - Ensure Home `nav[aria-label="verbs"]` heading hierarchy is consistent (evaluate replacing `<h2 class="home-suno-sign">` with `<span class="home-suno-sign">` or matching heading levels — note `test/home-ether.test.js:23` and `test/verbs.test.js:179` only match `.home-suno-sign a`, not `h2`!).
8. **Improve navigation discoverability & missing metadata (`static/station.css`, `concepts/hub.css`, `concepts/hub.js`, `concepts/birds1/index.html`, `site/render.js`):**
   - Add `:hover` / `:focus-visible` underline feedback to `.sign a` (`static/station.css:100-103`, `concepts/hub.css:110-112`, `concepts/birds1/birds1.css:150-152`) and `.home` (`birds1.css:110-127`) so users discover that page headings (especially on `/404.html`!) link home.
   - Add `tabindex="-1"` to `<main id="main">` across `site/render.js:235`, `concepts/hub.js:45`, `concepts/birds1/index.html:17`.
   - Add `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` to `concepts/hub.js:36` and `concepts/birds1/index.html:8`.
   - On `/unshared/`: add subtle `sr-only` section headings (`<h2>`) or `aria-label` landmarks for covers vs tracklist (keeping `h1.sign`'s immediate next sibling a `<div>` so `test/verbs.test.js:242` stays happy), and consider adding a skip-past-covers link or visual title reveal on hover/focus (while respecting `test/unshared.test.js` & `test/visual/pages.spec.js:25` which asserts no `.album-cap`).
   - On `/watching/`: show subtle horizontal scroll cue or visible thin scrollbar / prev-next affordance on narrow `< 1024px` hover devices in `across` mode so mouse users can scroll the strip without switching to `down`.

#### Priority P2 — Encode New Accessibility Rules as Automated Checks (Per `AGENTS.md`)

9. **Upgrade `test/visual/axe.spec.js`:**
   - Fail on **all** WCAG A/AA violations (not just `serious`/`critical` — remove the filter at `lines 28-30`).
   - Add scans for `/watching/` with `<dialog#scene>` open (both `is-review` and `is-still`) and with `layout: down`.
   - Add computed **focus-ring contrast check** across every focusable element on all 5 routes (focus each element via keyboard `Tab`, assert visible outline/border contrast >= 3:1 against its background and `opacity > 0`).
10. **Add keyboard & ARIA regression tests (`test/accessibility.test.js`, `test/home-ether.test.js`, `test/visual/pages.spec.js`, `test/visual/scale.spec.js`):**
    - Test that pressing printable keys on `/` does NOT hijack focus from links/body into `.spell input`.
    - Test `birds1` keyboard controls (Arrow rotation, `+`/`-` zoom, `Enter`/`Space` solo, `Escape` unsolo, `0` reset) and play button accessible name/state (`play` ↔ `stop`, no inverted `aria-pressed`).
    - Test `poster-prefs.js` announces poster on/off toggles via `.layout-live`.
    - Test `scale.spec.js` on a short landscape viewport (e.g., `640×360`) for `birds1` reflow.

### Milestone Sizing Assessment

- **Scope Assessment:** The codebase is small (~10.9k LOC), cohesive, and well-tested, so the full accessibility + UX work fits comfortably in **2 clean, focused milestones** (which also honors `AGENTS.md`: *"One concern per pull request"*):
  - **Milestone 1 — Accessibility Foundations & Automated A11y Checks (P0 + P2):** Fix all 6 invisible focus rings + spell focus + `.album-tile` focus clipping + `.ether-veil` focus reveal; fix WCAG 2.1.4 key hijack on Home; implement full keyboard controls + ARIA role/play-toggle fix + live region on `birds1`; fix `/watching/` toggle live announcements & dialog `close` event; encode focus-ring contrast, full-impact `axe`, and keyboard checks into `test/`.
  - **Milestone 2 — UX Polish & Navigation Affordances (P1):** Improve `/watching/` toggle clarity & narrow-hover horizontal scrolling; refine Home link summon responsiveness & spell live-region clarity; add hover/focus discoverability on `.sign a` & `/404.html`, `tabindex="-1"` on `main#main`, favicons on `unshared/`, and `/unshared/` keyboard navigation ergonomics (skip-to-tracks / cover hover title UX).
  - *(If the orchestrator prefers a single consolidated delivery milestone, all P0 + P1 + P2 items together touch ~10 source files and ~6 test files and are still small enough for 1 milestone with 2–3 well-scoped tasks.)*

---

## 5. Verification Method

To independently verify every observation and future fix:

1. **Install dependencies (required first in this sandbox):**
   ```bash
   cd /home/antigravity/mattdoesgh/mattdoes-site
   npm ci
   npx playwright install --with-deps --only-shell chromium
   ```
2. **Run full static/unit verification gate:**
   ```bash
   npm run test:fast
   npm run check
   ```
3. **Run real-browser visual, reflow, and axe suite:**
   ```bash
   npm run test:visual
   ```
4. **Inspect exact files cited above:**
   - Focus ring bugs: `static/station.css:76-80,408-413,867-872,1021-1037`, `static/hero.css:257-268`, `concepts/hub.css:77-81,115-131,447-453`, `concepts/birds1/birds1.css:222-224`
   - Key hijack & summon UX: `static/hero.js:726-809`
   - Veil focus trap: `static/ether.js:21-39`, `static/ether.css:128-137`, `concepts/hub.css:458-467`
   - `birds1` keyboard & ARIA: `concepts/birds1/index.html:16-31`, `concepts/birds1/birds1.js:818-839,1327-1366`
   - `/watching/` controls & dialog: `site/render.js:372-531`, `static/station.js:58-223`, `static/poster-prefs.js:131-155,301-319`
   - `/unshared/` structure & songs: `concepts/hub.js:19-58`, `lib/suno-songs.js:161-230`
   - Test/check gates: `test/accessibility.test.js`, `test/contrast.test.js`, `test/visual/{axe,pages,scale}.spec.js`, `test/poster-controls.test.js`, `test/home-ether.test.js`, `lib/repo-rules.js`, `lib/design-tokens.js`
5. **Invalidation conditions:**
   - If `asset-budget.json` thresholds are exceeded by new JS/CSS, `npm run check:assets` will fail.
   - If raw colors/sizes/fonts are added outside `site/tokens.css`, `npm run check:tokens` will fail.
   - If any new `.md` documentation file is tracked in git, `test/repo-rules.test.js` will fail.
   - If `AGENTS.md` Home ether rules (no flavor text/explanations, stable hover hit areas, clean phone layout) are breached, manual Pages preview review will reject the change.
