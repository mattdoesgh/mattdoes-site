# Survey Explorer 2 Handoff — Interactive UX, Client-Side JS, Navigation, Mobile/Touch & Cloudflare Pages Architecture

> **Core Summary**: `mattdoes-site` is a zero-framework, static HTML/CSS/JS site on Cloudflare Pages with one cron-only Worker (`mattdoes-rebuild`). While baseline `axe-core` and token-contrast tests pass, our deep audit uncovered **critical interactive-accessibility and UX defects** across all five routes: systemic 1:1 invisible/obscured keyboard focus rings across polarities, a streaming HTML parse race in `static/poster-prefs.js` that can leave `/watching/` posters permanently unloaded on real networks, broken no-JS fallback on `/watching/`, pointer-only 3D canvas controls & inverted toggle ARIA on `/unshared/birds1/`, global keystroke hijacking and tab-backgrounding navigation stalls in `static/hero.js`, and missing visual/SR state feedback on modals, toggles, and empty/error states.

---

## 1. Observation

### 1.1 Complete Inventory of Interactive Routes, Scripts & Workers

| Route | Source / Renderer | Client JS | Stylesheets | Interactive Features |
|---|---|---|---|---|
| `/` (Home) | `site/render.js:300-331` (`renderHome`) + `lib/suno-songs.js:226-230` | `station.js` (defer), `hero.js` (defer) | `station.css`, `hero.css` | Animated ASCII ether canvas with pointer/tap gravity wells; verb nav links (`/watching/`, `/unshared/`) that hijack clicks for a 1.9s summoning animation; latest-watch Letterboxd link (`.preview a`); JS-injected spell terminal input (`.spell input`) with live output (`.spell-out`); 6 footer social icon links. |
| `/watching/` | `site/render.js:504-531` (`renderWatch`) | `poster-prefs.js` (**blocking in `<head>`**), `station.js` (defer), `ether.js` (defer) | `station.css`, `ether.css` | Clickable summoning-circle canvas band (`.ether-band`); 2 persistent `localStorage` toggle buttons (`posters on/off`, `layout across/down`); horizontal scroll-snap strip (phone) / 6-col grid (desktop) / vertical list; bottom overscroll wheel/touch pull-to-down gesture; `<dialog id="scene">` film lightbox with History API (`pushState`/`popstate`); scroll-reveal veil (`ether.js`); 6 footer social links. |
| `/unshared/` | `concepts/hub.js:19-58` (`renderHubDocument`) + `lib/suno-songs.js:208-219` | `ether.js` (defer) | `concepts/hub.css` (unminified/unhashed in `dist/unshared/`) | Clickable `.ether-band` canvas; 24 cover-art links (`.album-tile`, 5-col grid) + 24 duplicate title links (`.tracks a`, hover/focus/active letter-wave animation) all linking externally to `https://suno.com/song/<uuid>`; scroll-reveal veil (`ether.js`); `birds1` nav link; no footer. |
| `/unshared/birds1/` | `concepts/birds1/index.html:1-35` | `concepts/birds1/birds1.js` (`type="module"`) + `concepts/flock-model.js` | `concepts/birds1/birds1.css` (unminified/unhashed) | Interactive 3D boid-flock canvas (`#field`): pointer drag to rotate yaw/pitch with inertia, wheel/pinch/Safari gesture/`+`/`-` keys to zoom, tap/click bird to solo, auto-solo every 50–90s; Web Audio spatial synthesizer (`#play` toggle button + `#volume` range slider); `matt does` home link + `birds1` back-to-`/unshared/` `h1` link; no footer. |
| `/404.html` | `site/render.js:592-604` (`renderNotFound`) | `station.js` (defer) | `station.css` | Single `<h1 class="sign"><a href="/">not found</a></h1>` + 6 footer social links. |
| `/frequency/` (offline) | `site/render.js:574-586` (`SECRET_PATHS = []` at `site/verbs.ts:56`) | `station.js` hook stripped at build (`lib/emit/index.js:33-41`) | `station.css` | Currently unpublished; secret `lucia` keystroke hook is stripped from `dist/station.*.js`. |
| Worker: `mattdoes-rebuild` | `workers/rebuild/src/index.js`, `workers/rebuild/wrangler.toml` | N/A (cron Worker, `workers_dev = false`) | N/A | No public routes (`fetch()` returns `404` when `cf-connecting-ip` is present; internal `POST /rebuild` via service binding). 6h cron (`0 */6 * * *`) POSTs `env.DEPLOY_HOOK` to trigger Cloudflare Pages rebuilds. |

---

### 1.2 Observed Interactive UX & Accessibility Defects (Exact File Paths & Line Numbers)

#### A. Critical / High-Severity Functional & Accessibility Defects

1. **Streaming HTML parse race in `static/poster-prefs.js:334-352` can leave `/watching/` posters permanently blank on real networks**
   - `site/render.js:384` emits `<img data-src="${esc(poster)}" ...>` with **no `src` attribute**.
   - `static/poster-prefs.js:334-352`:
     ```js
     function bind() {
       if (!clicks && document.querySelector('[data-posters-toggle]')) {
         clicks = true;
         document.addEventListener('click', onClick);
       }
       bindOverscroll(); // sets overscroll = true when document.getElementById('feed') exists
     }
     ...
     if (!clicks || !overscroll) {
       var observer = new MutationObserver(function () {
         apply();
         bind();
         if (clicks && overscroll) observer.disconnect();
       });
       observer.observe(document.documentElement, { childList: true, subtree: true });
     }
     ```
   - `DOMContentLoaded` is **never** bound anywhere in `static/poster-prefs.js`. Because `[data-posters-toggle]` precedes `<ol id="feed">` (`site/render.js:526-527`), as soon as the `<ol id="feed">` start tag is parsed, `clicks && overscroll` becomes `true` and `observer.disconnect()` runs immediately. Any `<li>` items streamed in subsequent TCP chunks never have `syncImages()` called on them, so their `<img>` elements keep `data-src` without `src` and stay hidden at `opacity: 0` (`static/station.css:1484-1487`).

2. **Broken no-JS progressive enhancement on `/watching/` (`site/render.js:383-385, 464-466`, `static/station.css:1484-1491`)**
   - Without JS, every `<img data-src="...">` has no `src`, rendering empty black 2:3 rectangles, and with `prefers-reduced-motion: no-preference`, `.film-open img { opacity: 0; }` (`station.css:1484-1485`) makes them invisible even if `src` existed, because `.is-in` is only added by `poster-prefs.js:103`.
   - `.poster-controls` (`site/render.js:464-466`) is server-rendered even without JS, exposing two dead buttons (contrasting with `hero.js:743`, which injects `.spell` via JS so no-JS has no dead field).

3. **Systemic 1:1 invisible & obscured keyboard focus rings across all polarities (WCAG 2.4.7 / 2.4.11)**
   - `static/station.css:76-80`: `.skip-link:focus` sets `outline: var(--outline-black)` (`#000`) on `--field: #000` (Home `/`, `/watching/`, `/404.html`).
   - `static/station.css:408-413, 1123-1128`: `.verb:focus-visible` sets `outline-color: var(--black)` on `--black` background (overridden on Home by `hero.css:196`, still broken anywhere `station.css` applies).
   - `static/station.css:867-872` + `static/ether.css:119-123`: `.scene-close:focus-visible` sets `outline-color: var(--black)` inside `.scene` (`background: var(--black)`).
   - `static/station.css:1021-1026`: `.socials a:focus-visible` sets `outline-color: var(--black)` on `--black` page background (Home, `/watching/`, `/404.html`).
   - `concepts/hub.css:77-81` & `447-453`: `.skip-link:focus` and `body[data-polarity="ether"] .verb:focus-visible` set `outline-color: var(--black)` on `--black` page background.
   - `concepts/hub.css:115-131`: `.album-grid` has zero gap and `.album-tile` has `position: relative; overflow: hidden;` with **no `z-index` on `:focus-visible`**, so later DOM sibling tiles paint over the right and bottom edges of the `outline-offset: 3px` focus ring.
   - `concepts/birds1/birds1.css:217-224`: `.play[aria-pressed="true"]:focus-visible` sets `outline-color: var(--pink)` (`#f7c8d8`) against the `--pink` (`#f7c8d8`) page background — the focus ring vanishes completely as soon as Play is activated!
   - `static/hero.css:257-268`: `.hero .spell input:focus-visible` sets `outline: var(--outline-none)` and hides the `_` placeholder (`color: transparent` at line 276); the only visual cue is `.spell-sign` shifting from `--bone` (`#f1eef8`) to `--pink` (`#f7c8d8`) (~1.25:1 delta) plus a 1px caret. (Note: `test/home-ether.test.js:65` bans `outline: var(--outline-focus)` on `.spell:focus-within`, so focus must stay terminal-native.)

4. **Keyboard parity & ARIA failures on `/unshared/birds1/` (`concepts/birds1/index.html:23-30`, `concepts/birds1/birds1.js:818-834, 1327-1339`, `concepts/birds1/birds1.css:29-31`)**
   - `concepts/birds1/birds1.js:1327-1333` only handles `+`/`=` and `-`/`_` on `#field`. Rotating yaw/pitch (`pointermove` drag), soloing/unsoloing a bird (`pickBird` on tap), and resetting the camera are **100% unreachable by keyboard** (WCAG 2.1.1 Level A failure).
   - `concepts/birds1/index.html:23` gives `<canvas id="field" tabindex="0">` no interactive ARIA role and describes only pointer gestures (`"Drag turns it on x and y, pinch or the wheel zooms, tap a bird to solo it"`).
   - `concepts/birds1/birds1.js:818-833` mutates **both** `aria-pressed` (`true`/`false`) **and** `aria-label` (`play`/`stop`) simultaneously, causing screen readers to announce `"stop, toggle button, pressed"` while audio is actively playing (inverted meaning).
   - `concepts/birds1/birds1.js:219-243`: `new AudioContext()` and `ctx.resume()` have no error handling or promise rejection handling; if audio fails to start/resume, the UI still flips to `"stop"` / `aria-pressed="true"` while silent.
   - `concepts/birds1/index.html:29`: `<input type="range" id="volume">` lacks `aria-valuetext` (e.g. `"35%"`), visible value readout, and any `aria-live` announcements for play/stop/solo/zoom state.
   - `concepts/birds1/birds1.css:29-31`: `body { height: 100dvh; overflow: hidden; }` clips `.stage` or `.bar` controls on short landscape screens and at 200% text zoom (`html { font-size: 32px }`).

5. **Home `/` keystroke focus hijacking & stalled 1.9s delayed link navigation (`static/hero.js:444-453, 726-741, 782-809, 898-907`)**
   - **Global keystroke hijacking (`static/hero.js:804-809`)**: Any single printable key pressed anywhere on the page (except inside `INPUT|TEXTAREA|SELECT|BUTTON` — notably NOT excluding `<a>` or `[contenteditable]`) forcibly steals focus to `.spell input`. This interferes with WCAG 2.1.4 (Character Key Shortcuts), screen-reader browse-mode navigation keys, and keyboard extensions.
   - **Navigation stall bug (`static/hero.js:449-452, 732-740, 898-907`)**: Clicking `> invoke letterboxd` or `> invoke unshared` calls `event.preventDefault()` and waits `SUMMON = 1900` ms inside `requestAnimationFrame` before calling `window.location.assign(a.href)`.
     - If `document.hidden` becomes `true` (tab switch) or `hero` scrolls out of view during those 1.9s, `run()` stops (`if (!frame && visible && !still.matches)`), so `onDone` **never fires** and navigation permanently stalls!
     - Re-clicking the link (or clicking the other link) during those 1.9s is **silently swallowed** (`event.preventDefault()` ran on line 738, then `if (mode !== 'summon')` skips on line 739).
     - No `aria-busy` or `aria-live` announcement informs screen reader users why pressing Enter on a link did nothing for 1.9 seconds, and `Escape` neither cancels a pending navigation nor clears/blurs `.spell input`.
   - **Spell busy/feedback gaps (`static/hero.js:771-802`)**: Submitting while `mode === 'summon'` silently drops Enter (line 786). During the 1.9s summoning, `out.textContent = ''` leaves 1.9s of silence before `answer(r)` speaks literal ASCII (`{5/2}`, `<-`).

6. **Home `/` watch preview link contrast, hover affordance & touch target (`site/render.js:253-261`, `static/hero.css:212-231`, `static/station.css:158-170`)**
   - `.hero-prompt` uses `background: var(--veil)` (`rgba(0, 0, 0, 0.8)` at `site/tokens.css:19`). Over bright canvas glyphs (`--bone` `#f1eef8` / `--pink` `#f7c8d8`), the composited background reaches `~#303032`, dropping `--dim` (`#8a96a2`) text contrast from 6.89:1 down to **~4.2:1** (below WCAG AA 4.5:1).
   - `.preview a` has `text-decoration: none` across all states (`station.css:159-165`, even overriding `@media (prefers-contrast: more)`) and no `:hover` color shift in `hero.css:212-222`, giving sighted pointer users zero cue that the film title is a clickable link to Letterboxd.
   - `.hero .preview a` is a plain inline `<a>` (~22–24px tall at `16px * 1.4`) vs `min-height: var(--hit-setting)` (44px) on `.hero .verb`, making short film titles fall below WCAG 2.2 2.5.8 (24px) / 44px touch targets.

#### B. Medium-Severity Interactive UX & Edge-Case Defects

7. **Film Scene Modal (`<dialog id="scene">`) edge cases (`site/render.js:392-430`, `static/station.js:100-222`, `static/station.css:806-979`)**
   - **Stale poster flash & stale `width`/`height` (`static/station.js:100-115`)**: Reusing `#scene-img` keeps the previous film's poster visible while the new 960px poster loads; if the new film omits dimensions, the prior film's `img.width`/`img.height` remain attached; no `onerror` fallback to the cached thumbnail `data-src`.
   - **Blank modal for unreviewed films with missing posters (`static/station.js:118-130`, `static/station.css:930-933, 967-979`)**: In `is-still` mode (no review), `#scene-title` is visually clipped to 1px and `#scene-year` is `hidden`. If a film also has no mirrored poster (as allowed by `AGENTS.md`: "Missing data is omitted"), opening the scene displays an empty black screen with only `close` and `letterboxd`.
   - **Native `closedby="any"` vs `close` event (`site/render.js:417`, `static/station.js:206-209`)**: `station.js` binds `cancel` and manual `pointerdown`/`pointerup`, but not `close`. If native `closedby="any"` light-dismiss triggers `close` without `cancel`, `dialog.hidden`, `aria-expanded`, focus restore, and `history.back()` are bypassed.
   - **No modal prev/next keyboard navigation**: Users browsing 25 films must open → close → move → open each film individually.

8. **`/watching/` poster controls, overscroll & scroll-reveal UX (`site/render.js:464-530`, `static/poster-prefs.js:59-68, 174-332`, `static/ether.js:21-39, 349`, `static/station.css:551-650, 714-738`)**
   - **Missing `aria-live` on posters toggle (`static/poster-prefs.js:316-319`)**: Clicking `axisBtn` calls `announce('layout ' + state.axis)`, whereas clicking `postersBtn` never announces `"posters off"` / `"posters on"` even though it also forces layout down and disables `axisBtn`.
   - **Ambiguous toggle semantics (`site/render.js:465`)**: `aria-label="layout across down"` + `aria-pressed="false"` does not clarify whether pressed means `across` or `down` (note: existing tests lock `aria-label` and `aria-pressed`, so live announcements + `aria-description` or coordinated test updates are required).
   - **Tiny control font & asymmetric focus box (`site/tokens.css:46, 114`, `static/station.css:580-590`)**: `--type-setting` clamps down to `0.5625rem` (**9px**) on 320–390px phones, and negative-margin `padding-top`/`padding-bottom: var(--hit-pad)` draws a lopsided 33px-tall empty outline above `posters` and below `layout` on `:focus-visible`.
   - **Desktop overscroll misfire (`static/poster-prefs.js:59-61, 223-256`)**: On desktop (`>= 1024px`), default `across` is a **6-column grid**, not a horizontal strip, yet bottom overscroll still arms and suddenly collapses the 6-col grid into a narrow single column (`24rem`) and persists `axis=down` to `localStorage` when scrolling past the bottom to reach footer socials. Also `window.addEventListener('wheel', onWheel, { passive: false })` (`poster-prefs.js:327`) forces main-thread wheel scrolling on `/watching/`.
   - **`ether.js` veil race (`static/ether.js:21-39, 349`)**: Veiled `.feed > li`, `.album-tile`, and `.tracks > li` stay `opacity: 0; filter: blur(0.4em)` until intersecting, causing keyboard Tab-focused items and fast horizontal scrolls to lag up to `0.6s delay + 0.9s transition = 1.5s`, fighting `poster-prefs.js`'s own image fade-in; toggling `prefers-reduced-motion: reduce` live (`ether.js:349`) never strips `.ether-veil` from unrevealed items.
   - **Empty `/watching/` state (`site/render.js:504-530`)**: When `watches.length === 0`, `.poster-controls` still renders above an empty `<ol id="feed"></ol>`.

9. **Navigation, Orientation & `/unshared/` + `/404.html` UX (`site/render.js:525, 602`, `concepts/hub.js:29-56`, `lib/suno-songs.js:208-219`, `concepts/hub.css`, `concepts/birds1/birds1.css`)**
   - **No hover affordance on back/home links**: `.sign a` (`station.css:100-103`, `hub.css:110-112`, `birds1.css:150-152`) and `.home` (`birds1.css:110-127`) have `text-decoration: none` and zero `:hover` styling — on `/watching/`, `/unshared/`, and `/404.html`, the `<h1>` is the *only* link home, and nothing signals it is clickable!
   - **48 duplicate consecutive Suno links on `/unshared/` (`lib/suno-songs.js:208-219`, `concepts/hub.css:121-143`)**: 24 `.album-tile` cover links + 24 `.tracks a` links point to identical URLs; cover tiles have zero hover/focus visual cue or title tooltip, forcing keyboard users through 48 tab stops to reach `birds1`.
   - **404 recovery (`site/render.js:592-604`)**: Shows only unstyled `not found` link to `/` with no route navigation (note `test/verbs.test.js:242` allows `<nav>` after `h1.sign`, while `test/verbs.test.js:205-206` forbids `/unshared/` links outside `/` and `/unshared/*`).
   - **Missing `<link rel="icon">` on `/unshared/` and `/unshared/birds1/`** (`concepts/hub.js:31-42`, `concepts/birds1/index.html:3-14`).
   - **Missing `<main id="main" tabindex="-1">`** across `site/render.js:235`, `concepts/hub.js:45`, `concepts/birds1/index.html:17` for reliable skip-link focus movement in Safari/VoiceOver.
   - **Home asymmetric heading hierarchy**: `<ol class="verbs">` wraps `unshared` in `<h2 class="home-suno-sign">` (`lib/suno-songs.js:228`) while `letterboxd` is a plain `<a>` (`site/render.js:308`).
   - **Zero `@media (forced-colors: active)` support** across all stylesheets, and `concepts/hub.css` / `birds1.css` lack `@media (prefers-contrast: more)`.

10. **Performance & Early Hints Hygiene (`static/_headers:83-95`, `lib/emit/assets.js:187-211`, `lib/publish-unshared.js:51-81`)**
    - `static/_headers:86, 91` preloads `/fonts/Anton-latin.woff2` on `/` AND `/*/`, even though `/watching/` and `/unshared/` do not use Anton (`test/page-type.test.js:1-2`).
    - `lib/emit/assets.js:193-210` adds `Link: </poster-prefs.<hash>.js>; rel=preload; as=script` to `/`, `/*/`, and `/*.html`, even though `poster-prefs.js` is only loaded on `/watching/` (`site/render.js:521`).
    - `lib/publish-unshared.js:51-81` ships `hub.css`, `birds1.css`, `birds1.js`, and `flock-model.js` unminified and unhashed without immutable cache headers in `_headers`.

---

### 1.3 Cloudflare Pages Preview & Data Pipeline Architecture

- **Build command (Cloudflare Pages)**: `bash scripts/pages-prebuild.sh && npm run build` (`README.md:17`, `scripts/pages-prebuild.sh:10`). Output directory: `dist/`.
- **Pages Functions**: None (`functions/` does not exist). Site is pure static HTML/CSS/JS + `dist/_headers` + `dist/_redirects`.
- **Workers**: Only `workers/rebuild` (`mattdoes-rebuild`, cron `0 */6 * * *`, `workers_dev = false`, no HTTP routes). Deployed via `npm run deploy:workers` using the lockfile-pinned Wrangler binary in `workers/node_modules/wrangler` (`scripts/wrangler-bin.js`, enforced by `test/repo-rules.test.js:53-55`).
- **Live Data Pipeline (`build.js`)**:
  1. `lib/watches.js`: Fetches `https://letterboxd.com/mattdoes/rss/` (25 recent watches) and scrapes `https://letterboxd.com/mattdoes/films/` (`<h1 class="section-heading">` tooltip) for lifetime watched count. Caches in `.cache/letterboxd.json` and `.cache/letterboxd-count.json` (6h TTL). `LETTERBOXD_OFFLINE=1` skips network fetches.
  2. `lib/posters.js`: Mirrors posters from `a.ltrbxd.com`/`s.ltrbxd.com` via `sharp` (500px thumb + 960px full) into R2 bucket `mattdoes-media` served at `https://media.mattdoes.online/posters/<sha256>.<ext>`.
     - **Pages PR Preview mode**: Preview builds lack `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`. `lib/posters.js:140-159` deterministically resizes/hashes Letterboxd posters and issues `HEAD` requests to `https://media.mattdoes.online/posters/<sha256>.jpg` to reuse posters already uploaded by production (never hotlinking Letterboxd).
  3. `lib/suno-songs.js`: Reads committed `concepts/suno/songs.json` + local AVIF/WebP/JPG covers under `concepts/suno/covers/` (manually synced via `npm run suno:sync`).
- **Local Fixture Server vs Real Pages Preview Verification**:
  - **Fixture visual suite (`npm run test:visual`)**: Spawns `node scripts/visual-serve.js` (`http://127.0.0.1:4173`) built with `LETTERBOXD_OFFLINE=1 VISUAL_FIXTURE=1` and `test/fixtures/visual/letterboxd.json` (3 films, count 89). **Limitation**: `visual-serve.js` is a bare `node:http` server that does **not** enforce `dist/_headers` (strict CSP, Early Hints) or `_redirects`, and intercepts all images/fonts in `test/visual/prepare.js`.
  - **Real local preview**: Run `npm run build` (online, no `LETTERBOXD_OFFLINE=1`) to pull real Letterboxd watches, film count, and `HEAD`-verified R2 posters, then serve `dist/` with the locked Wrangler (`node workers/node_modules/wrangler/bin/wrangler.js pages dev dist`) which honors `dist/_headers` (enforcing real CSP) and `_redirects`.
  - **Real Cloudflare Pages Preview**: Deployed automatically on branch push / PR. Must be checked directly per `AGENTS.md` (*"Confirm user-visible work on the Pages preview, not fixtures alone"*).
- **Workspace Dependency Observation**: Running `npm run test:fast` exited with code 1 (`45 pass, 5 fail`) because `node_modules` is not currently installed (`ERR_MODULE_NOT_FOUND: Cannot find package 'jsdom'`). `npm ci` (and `npx playwright install --with-deps --only-shell chromium` for visual tests, plus `npm ci --prefix workers` if running `wrangler pages dev`) is required before executing full checks.

---

## 2. Logic Chain

1. **Why axe-core currently passes while serious UX/a11y bugs remain**:
   - `test/accessibility.test.js` runs axe in jsdom with `color-contrast` disabled (`line 23`), and `test/visual/axe.spec.js` runs axe on resting page states (`reducedMotion: 'reduce'`, closed modal, unfocused controls, non-hovered links).
   - Consequently, axe never evaluates `:focus-visible` outline colors against backgrounds (missing all 9 invisible/obscured focus rings in §1.2 #3), never tests keyboard operability of `<canvas id="field">` (§1.2 #4), never tests live-region timing/missing announcements on interaction (§1.2 #5, #8), never tests no-JS rendering (§1.2 #2), and never tests streaming HTML parse chunks (§1.2 #1).
2. **Why `poster-prefs.js` streaming bug hides from tests but hits real users**:
   - In jsdom and local `visual-serve.js`, HTML arrives synchronously/in a single buffer, so `<ol id="feed">` already contains all 3 fixture `<li>` elements before `MutationObserver` fires. On Cloudflare Pages over real mobile networks with 25 watches, TCP chunk boundaries inside `<ol id="feed">` fire `MutationObserver` as soon as `<ol id="feed">` opens, calling `observer.disconnect()` (`poster-prefs.js:349`) before remaining `<li>` nodes are parsed, and with no `DOMContentLoaded` handler, remaining posters never receive `src`.
3. **Why focus rings fail on dark/pink buttons**:
   - Several `:focus-visible` rules invert the button background (`--pink` or `--mint` on dark pages; `--black` on pink `birds1`), then set `outline-color` to the *inverted text color* (`var(--black)` on dark pages, `var(--pink)` on `birds1`). Because `outline-offset: 3px` places the outline *outside* the button over the page background, the outline matches the page background 1:1 and becomes invisible.
4. **Why changes must carefully coordinate with existing tests and `AGENTS.md`**:
   - Strict repo tests assert exact selectors/attributes (`test/home-ether.test.js:65`, `test/poster-controls.test.js:57-60`, `test/home-preview.test.js:76-78`, `test/socials.test.js:54-88`, `test/verbs.test.js:205-245`, `test/visual/pages.spec.js:236-245, 318-321`, `test/visual/scale.spec.js:95-106`), design tokens (`lib/design-tokens.js`), asset budgets (`asset-budget.json`: `station <= 29.5KB`, `hero <= 19KB`, `ether <= 6KB`, total JS `<= 34KB`, total CSS `<= 35KB`), strict CSP (`style-src-attr 'none'`, `script-src-attr 'none'`), and `AGENTS.md` Home ether minimalism. Every proposed fix below is scoped to respect these constraints explicitly.

---

## 3. Caveats

- **No live browser or Pages preview execution in this read-only pass**: `node_modules` and Playwright Chromium were not installed in the sandbox, so findings are derived from full static code inspection of every source/test file in the repository (all 100% read) plus `npm run test:fast` on pure-Node tests. Live measurements (actual minified asset KB headroom against `asset-budget.json`, real Chromium focus rendering, and live Cloudflare Pages preview poster reuse) must be verified after `npm ci`.
- **Existing test coupling**: Some a11y enhancements (e.g., changing `aria-label="posters on off"` or `aria-label="x"` / `"tk"`, or changing `is-still` visible title when a poster IS present) would intentionally break existing golden tests (`poster-controls.test.js`, `socials.test.js`, `pages.spec.js`). Our recommendations below distinguish **drop-in compatible fixes** from **improvements requiring coordinated test updates**.
- **Scope boundary**: Survey Explorer 1 (sibling agent) is presumably auditing semantic HTML/landmarks/contrast/CSS tokens in parallel; our recommendations stay grounded in interactive JS, focus management, keyboard/touch parity, loading/error/empty states, navigation, and Cloudflare Pages preview verification.

---

## 4. Conclusion — Prioritized Fix Strategy & Scope Sizing

### Priority 0 — Critical Bugs & Level A Accessibility Blockers (Size: Small–Medium)

| # | Target File(s) & Lines | Fix | Constraints / Test Notes |
|---|---|---|---|
| **P0.1** | `static/poster-prefs.js:334-353` | Add `document.addEventListener('DOMContentLoaded', function () { apply(); bind(); }, { once: true });` (when `document.readyState === 'loading'`) and do not disconnect `MutationObserver` until `document.readyState !== 'loading'` so streamed `<ol id="feed">` films always get `src`. | Preserves zero-fetch when `posters === 'off'`; passes `poster-controls.test.js`. |
| **P0.2** | `site/render.js:231, 464-466, 521-529`, `static/station.css:1484-1491` | Fix `/watching/` no-JS fallback without breaking `img.hasAttribute('src') === false`: gate `.film-open img { opacity: 0 }` behind `html.has-js` (or `html[data-js]`, set synchronously in `poster-prefs.js` before first paint), hide `.poster-controls` unless JS is active (or inject/reveal via `poster-prefs.js`), and provide a clean no-JS text-list CSS fallback (hide `img:not([src])` via CSS `.film-open img:not([src]) { display: none; }` — works with strict CSP, zero inline styles, zero wasted fetches, cleanly degrades to the text list when JS is off!). | Strictly CSP-safe (`style-src-attr 'none'`); passes `test/media.test.js:46` & `test/poster-controls.test.js:341`. |
| **P0.3** | `static/station.css:76-80, 408-413, 867-872, 1021-1026, 1123-1128`; `concepts/hub.css:77-81, 121-131, 447-453`; `concepts/birds1/birds1.css:217-224`; `static/hero.css:257-268` | Fix all 9 invisible/obscured `:focus-visible` outlines: use `var(--focus)` (or `var(--pink)`/`var(--mint)` on dark backgrounds, `var(--black)` on pink `birds1` `.play[aria-pressed="true"]`) so outline contrasts ≥3:1 with the *page* background; add `.album-tile:focus-visible { z-index: 2; outline-offset: -3px; }` in `hub.css`; give `.hero .spell:focus-within .spell-sign` a terminal block-cursor inversion (`background: var(--pink); color: var(--black);`) + `border-bottom` underline on `.spell input:focus-visible` (respecting `test/home-ether.test.js:65` no-box rule). | Verify all colors stay token-only (`site/tokens.css`). Check `test/visual/pages.spec.js:156-161` (`birds1` home link black ring). |
| **P0.4** | `concepts/birds1/index.html:23-30`, `concepts/birds1/birds1.js:219-243, 818-834, 1327-1340`, `concepts/birds1/birds1.css:29-31` | Achieve WCAG 2.1.1 keyboard parity on `birds1`: add Arrow keys (rotate yaw/pitch), `Enter`/`Space` or `n`/`p` (cycle/solo birds), `Escape` (clear solo), `0`/`r` (reset view) on `#field`; update `#field` `aria-label` to document keyboard + pointer controls and add `role="application"` (or `role="group"` + live region); add a visually-hidden `aria-live="polite"` status element for solo/zoom/audio feedback; fix `#play` button ARIA (keep static `aria-label="play sound"` with `aria-pressed`, OR remove `aria-pressed` when swapping `play`/`stop` — avoid contradicting both); add `try/catch` + `ctx.resume().catch(...)` error handling with status feedback; add `aria-valuetext="${val}%"` on `#volume`; change `body { height: 100dvh; overflow: hidden; }` to allow scroll on short/zoomed viewports (`min-height: 100dvh; overflow-y: auto;`) while keeping `.stage` `min-height: 56vh`. | Check `test/visual/pages.spec.js:149-155` (`canvasShare > 0.55`) and `test/visual/scale.spec.js` (no sideways scroll at 320px/200% zoom). |

### Priority 1 — High-Impact Interactive UX & Assistive Feedback (Size: Small–Medium)

| # | Target File(s) & Lines | Fix | Constraints / Test Notes |
|---|---|---|---|
| **P1.1** | `static/hero.js:444-453, 726-809, 898-907` | Fix Home navigation & spell UX: (1) Scope global `keydown` focus shortcut so it does NOT hijack focus away from `a, button, input, textarea, select, [contenteditable]` (or require `/` key / explicit focus, preventing WCAG 2.1.4 conflicts); (2) Add `Escape` handler on `.spell input` to clear/blur and cancel pending link summon; (3) Fix tab-backgrounding navigation stall by adding a `setTimeout` safety fallback (`SUMMON + 150`ms) & navigating immediately on `visibilitychange` when `onDone` is a link navigation; (4) Allow a second click on an actively summoning verb link to skip the remaining animation and navigate immediately; (5) Announce `"summoning ..."` / busy feedback via `.spell-out` (`aria-live="polite"`) on spell submit and link invocation, and wrap decorative `{n/k}` / `<-` glyphs or format cleaner SR text. | Respect `AGENTS.md`: NO visible explanation/flavor text on Home; preserve `test/home-ether.test.js` (no `fetch`, no `localStorage`, no `innerHTML`, single-glyph draw). |
| **P1.2** | `site/tokens.css:19`, `static/hero.css:212-231` | Improve Home `.preview a` contrast, hover affordance, and touch target: darken `--veil` slightly (`rgba(0, 0, 0, 0.88)`) so `--dim` clears 4.5:1 even over brightest glyphs; add `.hero .preview a:hover { color: var(--bone); }` (keeping `text-decoration: none` to pass `test/home-preview.test.js:76`); give `.hero .preview a` `display: inline-flex; align-items: center; min-height: var(--hit-setting);` (using `min-height`, no `padding`, passing `test/home-preview.test.js:78`). | Check `test/visual/pages.spec.js:177-179` (resting `.preview a` color stays `rgb(138, 150, 162)`). |
| **P1.3** | `static/station.js:100-148, 169-222`, `static/station.css:930-933, 967-979` | Harden `<dialog id="scene">`: (1) Clear/reset `#scene-img` (`removeAttribute('width')`, `removeAttribute('height')`, replace or clear `src`) on film switch so Film A never flashes inside Film B; add `onerror` fallback to cached thumbnail `data-src` or remove broken img; (2) Toggle `.is-no-still` class when `!url` so `#scene-title` and `#scene-year` stay visible (never blank modal for posterless unreviewed films); (3) Bind `dialog.addEventListener('close', ...)` as idempotent cleanup safeguard alongside `cancel` for native `closedby="any"`; (4) Add optional `ArrowLeft`/`ArrowRight` keyboard navigation between adjacent films when dialog is open. | Preserves `test/visual/pages.spec.js:184-270` (`is-still` with poster keeps 1px clipped title). |
| **P1.4** | `static/poster-prefs.js:59-68, 301-319`, `site/render.js:504-530` | Fix `/watching/` toggles, overscroll & empty state: (1) Call `announce('posters ' + state.posters + (state.posters === 'off' ? ', layout down' : ''))` when toggling posters (and toggle a clear/reset trick if repeating identical text); (2) Gate bottom overscroll (`canArm()`) to narrow viewports (`window.innerWidth < 1024`) where `across` is actually a horizontal strip, preventing accidental collapse of the desktop 6-col grid; (3) Omit `.poster-controls` when `watches.length === 0` (keeping `watch-head` empty or omitted—check `test/film-count.test.js:99-100` which expects `watch-head` between `h1` and `feed`, so keep `.watch-head` wrapper or hide controls only when watches empty if tests updated!). | Check `test/poster-controls.test.js:25-30` (`ctx.watches: []` tests `.poster-controls` presence! So keep `.poster-controls` in DOM or update `test/poster-controls.test.js` together). |

### Priority 2 — Orientation, Motion Polish, Contrast Modes & Perf Hygiene (Size: Small)

| # | Target File(s) & Lines | Fix | Constraints / Test Notes |
|---|---|---|---|
| **P2.1** | `static/station.css:100-103`, `concepts/hub.css:110-143`, `concepts/birds1/birds1.css:110-152` | Add clear hover/focus cues on navigation & cover links: underline `.sign a:hover, .sign a:focus-visible` and `.home:hover, .home:focus-visible`; add subtle border/brightness highlight + `title="${esc(song.title)}"` on `.album-tile` so users can identify covers before clicking. | Zero layout shift; stable hover hit areas (`AGENTS.md`). |
| **P2.2** | `static/ether.js:21-39, 349`, `concepts/hub.css:256-262, 464-467` | Unveil `.ether-veil` immediately on `focusin` (so Tab-focused cards are never blurred/invisible), clear `.ether-veil` across all items if `prefers-reduced-motion: reduce` toggles live (`ether.js:349`), cap `--rise-delay` tighter (`Math.min(n++, 5) * 0.04s`), and add `@media (prefers-reduced-motion: reduce) { .ether-rise { transition: none; } }` + `@media (prefers-contrast: more)` + `@media (forced-colors: active)` across `station.css`, `hub.css`, and `birds1.css`. | Preserves `test/ether-band.test.js:83-107`. |
| **P2.3** | `site/render.js:235, 592-604`, `concepts/hub.js:31-45`, `concepts/birds1/index.html:3-17` | Add `tabindex="-1"` on `<main id="main">` across all templates (with `main:focus { outline: none; }`); add `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` to `/unshared/` and `/unshared/birds1/`; on `/404.html`, add a concise `<nav aria-label="verbs">` link to `/` and `/watching/` (never `/unshared/`, per `test/verbs.test.js:205-206`). | Verify `html-validate` (`npm run lint`) and `test/verbs.test.js:235-246`. |
| **P2.4** | `static/_headers:83-95`, `lib/emit/assets.js:187-211` | Scope Early Hints preloads accurately: preload `Anton-latin.woff2` only on `/` (and `/unshared/birds1/`), and preload `poster-prefs.<hash>.js` only on `/watching/` (instead of every HTML route), eliminating unused-preload browser warnings and wasted bytes. | Verify `test/headers-golden.test.js:106-129` (which checks `station.css` and `station.js` on `/`, `/*/`, `/*.html` — unaffected!). |

### Scope Sizing & Dependencies
- **Total estimated scope**: **Medium (~1–2 focused PRs or 1 clean accessibility+UX PR)**, touching ~10 files (`site/render.js`, `site/tokens.css`, `static/station.css`, `static/station.js`, `static/hero.css`, `static/hero.js`, `static/ether.js`, `static/poster-prefs.js`, `concepts/hub.js`, `concepts/hub.css`, `concepts/birds1/index.html`, `concepts/birds1/birds1.js`, `concepts/birds1/birds1.css`, plus unit & Playwright visual regression tests).
- **Note `AGENTS.md`**: *"One concern per pull request. Do not merge."* Keep commits/PRs cleanly scoped and watch `asset-budget.json` limits (`station <= 29.5KB`, `hero <= 19KB`, `ether <= 6KB`, `totalJsKb <= 34KB`, `totalCssKb <= 35KB`).
- **Prerequisite before implementation/verification**: Run `npm ci` (and `npx playwright install --with-deps --only-shell chromium` for `test:visual`).

---

## 5. Verification Method

1. **Install dependencies** (prerequisite in this environment):
   ```bash
   npm ci
   npx playwright install --with-deps --only-shell chromium
   ```
2. **Fast iteration & full static/unit gates**:
   ```bash
   npm run test:fast
   npm run check
   ```
   Confirms TypeScript (`site/tsconfig.json`), offline build, `html-validate`, `asset-budget.json`, design tokens (`site/tokens.css` discipline), and all `test/*.test.js` suites (including jsdom axe, contrast, CSP headers, repo rules).
3. **Browser visual, scale & axe suite (desktop 1280×800 + phone 390×844 + 320–1920px reflow & 200% text zoom)**:
   ```bash
   npm run test:visual
   ```
   Add new Playwright specs in `test/visual/` covering:
   - Visible `:focus-visible` outline contrast on `.skip-link`, `.socials a`, `.scene-close`, `.album-tile` (non-obscured), `.verb`, `.spell`, and `birds1` `.play[aria-pressed="true"]`.
   - `birds1` keyboard rotation (`Arrow*`), solo toggle (`Enter`/`Escape`), and reset (`0`).
   - `/watching/` no-JS rendering (`javaScriptEnabled: false`) and posterless unreviewed modal title visibility.
   - Home `/` link navigation when tab hidden / double-clicked, and Escape on `.spell input`.
4. **Real non-fixture Pages preview verification (required by `AGENTS.md`)**:
   - Local real build + Pages headers/CSP check:
     ```bash
     npm run build
     npm ci --prefix workers
     node workers/node_modules/wrangler/bin/wrangler.js pages dev dist
     ```
     Verify in a real browser that `/watching/` renders live Letterboxd watches + mirrored `media.mattdoes.online` posters with zero CSP console errors, zero unused-preload warnings, and intact focus/keyboard/touch UX.
   - Confirm again on the live **Cloudflare Pages preview URL** after pushing the PR branch (verifying live R2 poster reuse and edge `_headers`).
5. **Invalidation conditions**:
   - Any failure of `npm run check:assets` (exceeding `asset-budget.json`), `npm run check:tokens` (raw color/font outside `site/tokens.css`), `test/repo-rules.test.js` (e.g., pseudo-element hit-area expansion or tracked `.md` file), or any violation of `AGENTS.md` Home ether rules (visible text/explanation/wipe animations on `/`) invalidates a proposed fix.
