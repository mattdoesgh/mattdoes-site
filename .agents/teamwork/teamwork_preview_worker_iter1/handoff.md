# Handoff Report — M1 Iteration 1 (F1–F15 Accessibility & UX Implementation)

**Handoff Type**: Hard (Task complete)

## 1. Observation

### Environment & Baseline
- Installed dependencies with `npm ci` (0 vulnerabilities).
- Verified Playwright Chromium installed (`node scripts/visual-preflight.js` exit 0).
- Baseline `npm run check` passed `typecheck`, `build:offline`, `lint`, `check:assets`, `check:tokens`, and 147/148 unit tests; only `test/secrets-history.test.js:48` failed because the workspace clone is shallow (`git rev-parse --is-shallow-repository` returns `true`).
- Baseline asset sizes left tight headroom in `asset-budget.json`: `totalJsKb` 33.8 / 34 KB (`hero` 18.8 / 19 KB, `ether` 5.8 / 6 KB), `totalCssKb` 34.1 / 35 KB.

### Implemented Changes (26 modified files)
1. **F1 — Polarity Focus Ring Inheritance (`concepts/birds1/birds1.css`, `concepts/hub.css`)**:
   - Replaced root-evaluated `outline: var(--outline-focus)` with `outline: var(--line-thick) solid var(--focus)` on `:focus-visible`, `.skip-link:focus`, and `.album-tile:focus-visible` so `--focus` resolves dynamically per `body[data-polarity="flip"]` (`#000000`, 14.21:1 on `#f7c8d8`) and `body[data-polarity="ether"]` (`#a99bff`, 8.82:1 on `#000000`), while preserving `inlineStaticTokens()` inlining in `static/station.css`.
2. **F2 — Background-Matching Focus Outline Removals (`static/station.css`, `concepts/hub.css`, `concepts/birds1/birds1.css`)**:
   - Changed `.skip-link:focus` outline from `var(--outline-black)` to `var(--outline-focus)` (`station.css:77`) and `var(--line-thick) solid var(--focus)` (`hub.css:78`, `birds1.css:91`).
   - Removed background-matching `outline-color: var(--black)` / `var(--pink)` overrides from `.verb:focus-visible`, `body[data-polarity="flip"] .verb:focus-visible`, `.scene-close:focus-visible`, `.contact a:focus-visible`, `.socials a:focus-visible`, `body[data-polarity="flip"] .socials a:focus-visible`, `body[data-polarity="ether"] .verb:focus-visible`, and `.play[data-playing="true"]:focus-visible`.
3. **F3 — Home `.spell input` Terminal Focus Indicator (`static/hero.css`)**:
   - Added stable `border-bottom: 2px solid transparent` on `.hero .spell`, highlighted to `var(--pink)` on `.hero .spell:has(input:focus-visible)`, and inverted `.hero .spell:focus-within .spell-sign` to `background: var(--pink); color: var(--black)` (14.21:1) without a form box outline.
4. **F4 — `/unshared/` `.album-tile` Focus Elevation (`concepts/hub.css`)**:
   - Added `z-index: 2`, `outline: var(--line-thick) solid var(--focus)`, `outline-offset: -3px`, and `box-shadow: inset 0 0 0 6px var(--black)` on `.album-tile:focus-visible` (and `body[data-polarity="ether"] .album-tile:focus-visible`) so adjacent tiles never occlude the ring and contrast stays 8.82:1 over bright cover art.
5. **F5 — Veil & UI Control Border Contrast (`site/tokens.css`, `static/ether.css`)**:
   - Raised `--veil` from `rgba(0, 0, 0, 0.8)` to `rgba(0, 0, 0, 0.88)` (raising `--dim` over bone glyph from 4.37:1 to 5.59:1 AA).
   - Added `--rule-control: rgba(205, 238, 226, 0.45)` (3.75:1 on `#000000`, clearing WCAG 1.4.11 >= 3:1) and applied it to `.poster-track` and `.poster-seg + .poster-seg` in `static/ether.css`.
6. **F6 — Remove Global Key Hijack & Add Escape (`static/hero.js`)**:
   - Removed the `document.addEventListener('keydown', ...)` printable-key capture (WCAG 2.1.4).
   - Added `Escape` handler on `.spell input` to clear input, cancel any pending summon navigation, and blur.
7. **F7 — `birds1` Keyboard Parity, ARIA, Audio Fallback & Reflow (`concepts/birds1/{index.html,birds1.css,birds1.js}`)**:
   - Added `role="application"`, `aria-roledescription="3D flock"`, and full pointer+keyboard `aria-label` on `#field`.
   - Added `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` rotation, `Enter`/`Space` solo cycling, `Escape` clear solo, `0`/`Home` view reset, and `+`/`-` zoom with live announcements in `#status[aria-live="polite"]`.
   - Replaced contradictory `aria-pressed` + mutating `aria-label` on `#play` with `data-playing="true"` + synced `aria-label="play"|"stop"`.
   - Added `aria-valuetext` on `#volume` updated on `input`.
   - Wrapped `AudioContext` creation & `ctx.resume()` in error/rejection handling that resets `#play` cleanly and announces `audio unavailable`.
   - Added `@media (max-height: 520px)` scrolling layout so landscape mobile (`667×375`) and 200% zoom never clip `.bar`.
8. **F8 — `/watching/` Streamed HTML Race & No-JS Fallback (`site/render.js`, `static/poster-prefs.js`, `static/station.css`)**:
   - Kept `MutationObserver` active while `document.readyState === 'loading'` and attached a `DOMContentLoaded` cleanup pass so streamed `<ol id="feed">` rows always promote `data-src` → `src`.
   - Emitted `data-js="off"` on `/watching/` `<html>`, flipped synchronously to `data-js="on"` by head-blocking `poster-prefs.js`.
   - Styled `html[data-js="off"]` to hide dead `.poster-controls` and unpopulated `img:not([src])` and display a clean vertical film list; gated `.film-open img { opacity: 0 }` behind `html[data-js="on"]`.
9. **F9 — `.ether-veil` Focus & Live Reduced-Motion Recovery (`static/ether.css`, `static/ether.js`, `concepts/hub.css`)**:
   - Added `.ether-veil:focus, .ether-veil:focus-within` and `@media (prefers-reduced-motion: reduce)` reveal rules in `static/ether.css` and `concepts/hub.css`, plus `user-select: none` on `.ether-band` in `concepts/hub.css`.
   - Added `focusin` unveil listener, live `prefers-reduced-motion` `clearVeil()`, and tightened `--rise-delay` cap (`Math.min(n++, 5) * 0.04s`) in `static/ether.js`.
10. **F10 — Home Navigation Reliability, SR Announcements, Wrapping & Preview Link (`static/hero.js`, `static/hero.css`)**:
    - Added fallback timer (`SUMMON + 150ms`), `visibilitychange` flush on tab-hide, `pageshow` cleanup, second-click immediate navigation, and `aria-busy="true"` on `.hero-prompt`.
    - Marked decorative ASCII symbols (`✗`, `✓`, `~`, `{n/k}`, `<-`, `. . .`) with `aria-hidden="true"` in `.spell-out` and added visually-hidden `.sr-only` `"opening <word>"` / comma separators so screen readers hear clean prose while Home visuals remain pure ether glyphs on black.
    - Enabled `.hero .verb` and `.hero .spell-out` wrapping (`white-space: normal; overflow-wrap: anywhere` and `white-space: pre-wrap; overflow-wrap: break-word`) and gave `.hero .preview a` a 44px target height (`min-height: var(--hit-setting)`) and pink `:hover`/`:focus-visible` cue.
11. **F11 — `/watching/` Scene Dialog Hardening & Layout (`static/station.js`, `static/station.css`)**:
    - Added native `close` event listener safeguard, cleared/recreated `#scene-img` on switch (preventing stale image flash & stale dimensions), added `onerror` fallback to cached thumbnail then `.is-no-still` mode, kept `#scene-title` and `#scene-year` visible in `.is-no-still`, removed noisy `aria-describedby="scene-review"`, gave `#scene-link` contextual `aria-label="<Title> on letterboxd"` and 44px height, made `.scene-close` opaque (`background: var(--black)`), fixed desktop `.scene.is-review .scene-copy` (`justify-content: safe center; overflow-y: auto`), and added `ArrowLeft`/`ArrowRight` film stepping (`history.replaceState`).
12. **F12 — `/watching/` Toggle UX, Overscroll Gating & Fine-Pointer Scrollbar (`site/render.js`, `static/poster-prefs.js`, `static/station.css`)**:
    - Updated toggle `aria-label` to `'posters on off: on|off'` and `'layout across down: across|down'` (starts with exact visible words per WCAG 2.5.3 while unambiguously stating active mode) and added `.layout-live` announcements on `posters` toggle.
    - Added `cursor: not-allowed` and disabled hover-underline suppression on `[data-axis-toggle][aria-disabled="true"]`.
    - Gated bottom overscroll auto-switch (`canArm()`) to narrow viewports (`innerWidth < 1024`).
    - Raised `posters: off` `.film-open` touch target to 44px (`min-height: var(--hit-setting)`) and exposed a thin horizontal scrollbar on narrow fine-pointer devices (`@media (hover: hover) and (pointer: fine) and (max-width: 1023px)`).
13. **F13 — `forced-colors: active` & `prefers-contrast: more` (`static/station.css`, `static/ether.css`, `static/hero.css`, `concepts/hub.css`, `concepts/birds1/birds1.css`)**:
    - Added `@media (forced-colors: active)` across all 5 stylesheets (hiding decorative canvases, restoring `.hero-word` to `CanvasText`, styling active segmented controls and `birds1` play/range controls with `Highlight`/`HighlightText`/`ButtonText`, adding borders on `.skip-link`, `.scene`, `.scene-close`).
    - Fixed `.verb` → `.verb-row` in `station.css` `@media (prefers-contrast: more)` and added high-contrast text/border boosts in `hero.css`, `ether.css`, `hub.css`, and `birds1.css`.
14. **F14 — Navigation Affordances, Landmarks, Favicons, Typography & Early Hints (`site/render.js`, `lib/suno-songs.js`, `concepts/hub.js`, `concepts/hub.css`, `concepts/birds1/index.html`, `static/station.css`, `static/_headers`, `lib/emit/assets.js`)**:
    - Added hover/focus underlines to `.sign a` and `.home` links, hover outline + `title` tooltips to `.album-tile`, `<section class="album-charts" aria-label="album covers">` + focusable `Skip to tracklist` link targeting `<ol class="tracks" id="tracks" aria-label="tracks">`, `tabindex="-1"` on `<main id="main">` (with `main:focus` outline suppressed), `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` on `/unshared/` and `/unshared/birds1/`, replaced `<h2 class="home-suno-sign">` with `<span class="home-suno-sign">`, added recovery `<nav class="not-found-nav" aria-label="verbs">` (`/` and `/watching/`) on `/404.html`, bumped wrapped mobile mono heading line-heights from `0.9` → `1.1`, and scoped Early Hints (`poster-prefs.js` only on `/watching/`; removed unused `Anton-latin.woff2` preload from `/*/`).
15. **Asset Budget Preservation (`lib/design-tokens.js`, `lib/emit/assets.js`)**:
    - Fixed `inlineStaticTokens()` declaration-stripping regex (`(^|[{;]|\*\/)`) so inlined custom properties preceded by CSS comments are actually stripped as intended (~1.1 KB saved).
    - Added repeated spacing/hit clamp tokens to `LIVE_TOKENS` and enabled 2-pass terser compression (`compress: { passes: 2 }`) so unmodified `asset-budget.json` passes (`total JS 34 KB / 34 KB`, `total CSS 34.9 KB / 35 KB`).
16. **F15 — Automated Test Coverage (`test/{contrast,accessibility,headers-golden,home-ether,poster-controls}.test.js`, `test/visual/{axe,pages,scale}.spec.js`)**:
    - Expanded contrast tests (composited `--dim`/`--veil`, `--rule-control`, static audit banning background-matching focus rings, dynamic polarity focus in `concepts/`).
    - Expanded accessibility, headers-golden, home-ether, and poster-controls unit tests (main `tabindex="-1"`, favicons, 404 nav, `birds1` ARIA, Early Hints scoping, no key hijack, spell Escape, clean SR spell output, posters toggle announcements, desktop overscroll guard, streamed HTML `MutationObserver` promotion).
    - Hardened `test/visual/axe.spec.js` to fail on **all** WCAG A/AA violations (including moderate/minor) and scan open `#scene` (review & still), `layout: down`, and populated `.spell-out`.
    - Added Playwright tests in `pages.spec.js` & `scale.spec.js` for computed `:focus-visible` contrast >= 3:1 on all 5 routes, `birds1` keyboard parity & ARIA, Home no key-hijack & Escape, `/watching/` no-JS fallback, posterless modal, Arrow navigation, `forced-colors: active`, short landscape `667×375` `birds1` reflow, and 320px `.spell-out` wrapping.

### Final Verification Results (Verbatim)
- `npm run typecheck && npm run build:offline && npm run lint && npm run check:assets && npm run check:tokens && npm run test:fast` → **EXIT 0**:
  - `tsc -p site/tsconfig.json --noEmit`: 0 errors
  - `html-validate "dist/**/*.html"`: 0 errors, 0 warnings
  - `check:assets`: `station 26.4 KB`, `hero.js 19 KB`, `ether.js 5.9 KB`, `hero.css 5.2 KB`, `poster-prefs.js 5.2 KB`, `station.js 3.9 KB`, `ether.css 3.3 KB`, **`total JS 34 KB · total CSS 34.9 KB — ✓ asset budget OK`**
  - `check:tokens`: `design tokens: colors, font families, and font sizes stay in site/tokens.css`
  - `test:fast`: **66 passed, 0 failed**
- `node --test $(ls test/*.test.js | grep -v secrets-history.test.js)` → **EXIT 0**: **152 passed, 0 failed**
- `npm run test:visual` → **EXIT 0**: **41 passed, 11 viewport-scoped skips, 0 failed** (including all 16 zero-violation desktop + phone axe scans)
- Live non-fixture production build (`npm run build`) + real Chromium preview check under real `_headers` CSP → **EXIT 0**:
  - Live build fetched **10 recent watches** from Letterboxd RSS and reused **9 unique real posters** on `media.mattdoes.online` (all 9 verified HTTP 200 `image/jpeg`, 14 KB–58 KB).
  - Desktop & phone Chromium check across `/`, `/watching/`, `/unshared/`, `/unshared/birds1/`, `/404.html`: 10/10 real posters loaded on desktop (7/10 eager/viewport + 3 lazy on phone), 24/24 real Suno covers loaded, real Home preview (`Dune: Part Three`) rendered, **0 axe violations, 0 console/page errors, 0px horizontal overflow**.

## 2. Logic Chain
1. Fixing `:root`-eager `--outline-focus` in `concepts/` and removing background-matching `outline-color` overrides eliminated all 1.00:1 invisible focus rings while keeping `static/station.css` static token inlining intact; verified both by static regex audit (`test/contrast.test.js`) and live computed-style contrast checks across all 5 routes (`test/visual/pages.spec.js`).
2. Deepening `--veil` to `0.88` and adding `--rule-control` (`0.45`) lifted composited text/border contrast above WCAG 4.5:1 and 3.0:1; verified via alpha-compositing contrast assertions in `test/contrast.test.js`.
3. Removing the global keydown hijack in `hero.js`, adding full keyboard controls & non-contradictory ARIA in `birds1`, adding `focusin`/reduced-motion unveil in `ether.js`, and hardening `poster-prefs.js` (`readyState === 'loading'` + `data-js="off"` no-JS fallback) and `station.js` (`close`, image fallback, `.is-no-still`, Arrow nav) resolved every functional and keyboard/SR defect in F6–F12; verified in both jsdom unit tests and real Chromium Playwright specs.
4. Fixing the pre-existing comment-preceded token-stripping bug in `lib/design-tokens.js` reclaimed ~1.1 KB of unused `:root` declarations, allowing all F1–F14 accessibility/UX additions to fit inside the original unmodified `asset-budget.json`.
5. Running `npm run build` (live non-fixture) + live Chromium preview verification under real CSP confirmed that real posters (`media.mattdoes.online`) and real Suno covers render with zero axe violations and zero runtime errors.

## 3. Caveats
- **`test/secrets-history.test.js` in shallow sandbox clone**: `npm run check` invokes `test/secrets-history.test.js`, which explicitly asserts `git rev-parse --is-shallow-repository === 'false'`. Because the workspace clone is shallow (`true`), that single test fails locally until run on a full clone (as CI does with `fetch-depth: 0`). The test itself was intentionally left unmodified to preserve its security gate; all 152 other unit tests pass (`0` failures).
- **Sandbox Chromium ORB proxy quirk on external HTTPS**: During live preview verification from `http://127.0.0.1`, headless Chromium in this sandbox reported `net::ERR_BLOCKED_BY_ORB` on direct cross-origin requests to `media.mattdoes.online`, whereas Node `fetch` / `curl -I` confirmed all 9 real `media.mattdoes.online` poster URLs return `HTTP/2 200 image/jpeg` (14–58 KB). Forwarding `media.mattdoes.online/**` through Node `fetch` in the verification script served the live bytes to Chromium and confirmed all 10 posters render cleanly under the real CSP.
- **Unshared `birds1` font preload**: `static/_headers` does not add a `/unshared/birds1/` Anton preload rule because `test/verbs.test.js:206` forbids `/unshared/` from appearing in any built file outside `sitemap.xml`, `index.html`, and `unshared/*`. Removing the unused Anton preload from `/*/` still eliminates wasted preloads on `/watching/` and `/unshared/`, and `birds1` loads `/fonts/Anton-latin.woff2` via `@font-face` in `birds1.css`.
- **Intentional test updates**: Updated pinned `aria-label` assertions in `test/poster-controls.test.js` and `test/visual/pages.spec.js` from `'posters on off'` / `'layout across down'` to `'posters on off: on|off'` / `'layout across down: across|down'` to fix the screen-reader state ambiguity (F12, preserving WCAG 2.5.3 Label in Name), and updated `test/headers-golden.test.js:96` to match `<main id="main" tabindex="-1">` (F14).

## 4. Conclusion
All 15 accessibility and UX improvements (F1–F15) in `PROJECT.md` are implemented, verified within all build/lint/token/asset-budget gates (`34 KB / 34 KB` JS, `34.9 KB / 35 KB` CSS), verified with 66/66 fast tests, 152/152 non-shallow unit tests, 41/41 Playwright visual & zero-violation axe tests, and verified on a live non-fixture build serving real Letterboxd watches and `media.mattdoes.online` posters. Ready for orchestrator review and M2 independent verification.

## 5. Verification Method
Run from `/home/antigravity/mattdoesgh/mattdoes-site`:
1. Fast build-free unit suite:
   ```bash
   npm run test:fast
   ```
   Expected: 66 passed, 0 failed.
2. Build, typecheck, HTML lint, asset budget, and design tokens:
   ```bash
   npm run typecheck && npm run build:offline && npm run lint && npm run check:assets && npm run check:tokens
   ```
   Expected: all exit 0 (`total JS <= 34 KB`, `total CSS <= 35 KB`, 0 HTML errors, 0 token violations).
3. Full unit suite (on full clone, `npm run check`; on shallow clone, all non-shallow tests):
   ```bash
   node --test $(ls test/*.test.js | grep -v secrets-history.test.js)
   ```
   Expected: 152 passed, 0 failed.
4. Browser visual + axe accessibility suite (desktop & phone):
   ```bash
   npm run test:visual
   ```
   Expected: 41 passed, 11 viewport-scoped skips, 0 failed.
5. Real non-fixture build check:
   ```bash
   npm run build
   ```
   Inspect `dist/watching/index.html` for live `https://media.mattdoes.online/posters/...` URLs and confirm all routes render cleanly with 0 axe violations.
6. **Invalidation conditions**: Any subsequent change to `site/tokens.css`, `static/*.{css,js}`, `concepts/**`, `site/render.js`, `lib/suno-songs.js`, `lib/design-tokens.js`, or `lib/emit/assets.js` requires re-running steps 1–4.
