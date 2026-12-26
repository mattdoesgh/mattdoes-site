# Handoff Report — Challenger 2 (`teamwork_preview_challenger`) M1 Iteration 1

**Handoff Type**: Hard (Task complete)
**Verdict**: **`FAIL`**

---

## Challenge Summary

**Overall risk assessment**: **HIGH**

Worker 1's implementation passed **most** adversarial runtime probes — notably the chunked HTML streaming race (`static/poster-prefs.js`), No-JS `/watching/` progressive enhancement (controls hidden, zero empty `<img>` boxes, clickable links), `<dialog id="scene">` stale-image cleanup, `onerror` fallback chain, native `dialog.close()` light-dismiss cleanup, `ArrowLeft`/`ArrowRight` stepping with `replaceState`, `/watching/` toggle live announcements & desktop overscroll guard, `/unshared/` `.album-tile:focus-visible` non-occlusion & `.ether-veil` `focusin` reveal, and `/404.html` recovery nav & `.sign a` underline.

However, empirical headless Chromium probes reproduced **1 High (WCAG 1.4.4 / 1.4.10 silent clipping)** bug and **2 Medium** accessibility/UX bugs (plus 3 Low polish findings) that warrant **`FAIL`** before approving M1 Iteration 1.

---

## 1. Observation

All empirical probes ran in headless Chromium (`playwright`) against isolated builds generated via `emit()` from `lib/emit/index.js` into a temp directory (never touching repo `dist/` or the working tree), served over local HTTP on ephemeral port `0` with production CSP headers parsed from `_headers`. All temp directories were removed after execution.

### Reproduced Failures & Defects

#### [High] Challenge 1 — Home (`/`) `.hero .verb` silently clipped off the top of `.hero-pin` at `320×568` + `200%` text zoom
- **Location**: `static/hero.css:18, 24-29, 116-127`, `site/tokens.css:67`
- **Assumption challenged**: Making `.hero .verb` and `.hero .spell-out` wrap (`F10`) prevents clipping inside `.hero-pin { overflow: clip }`.
- **Empirical Observation (verbatim Chromium measurements at `320×568` with `html { font-size: 32px }`)**:
  1. With **exact real production latest watch title** (`"Dune: Part Three"`) + **real spell submission** (`constellation` → `✗ unanswered  {10/4}  . . .`, `outH: 90px`):
     - `.hero-pin`: `height = 640px`, `top = 0px`, `overflow: clip` (`--hero-min: 20rem` = `640px`).
     - `.hero-prompt` (`position: absolute; bottom: 0`): `height = 710px`, **`top = -70px`**.
     - `.hero .verb` (`> invoke letterboxd`): **`top = -22px`, `bottom = 157px`** — top of the primary navigation link is silently clipped above `pinTop = 0` and cannot be scrolled into view!
  2. With `"Dune: Part Three"` + **empty** `.spell-out`: `.hero-prompt` is already `666px > 640px` (`promptTop = -26px`, `verbTop = 22px`).
  3. With a longer 50-char film title (`Dune: Part Three — Adversarial Long Review Edition`) + longest real `.spell-out`:
     - `.hero .verb`: **`top = -166px`, `bottom = -32px`** inside `.hero-pin` (`top = 0px`, `bottom = 640px`) — **100% clipped out of existence (0 visible pixels, unscrollable, unclickable)** while `documentElement.scrollWidth <= clientWidth` reports `0px` overflow!
  4. Even at `390×844` + `200%` zoom with `"Dune: Part Three"` + real spell answer: `.hero-prompt` (`658px`) already exceeds `.hero-pin` (`640px`, `promptTop = -18px`).
- **Blast radius**: Low-vision users at 200% text zoom on narrow screens (WCAG 1.4.4 Resize Text / 1.4.10 Reflow) lose access to the primary `> invoke letterboxd` link on the home page with no scrollbar to reach it.
- **Mitigation**: Keep `.hero-prompt` in normal flex flow inside `.hero` (e.g. `.hero { display: flex; flex-direction: column; justify-content: flex-end; min-height: var(--hero-min); }` with the canvas/word/log inside an `overflow: clip` background `.hero-pin` layer, and `.hero-prompt { position: relative; z-index: 1; margin-top: auto; }`) so `.hero` expands vertically whenever `.hero-prompt` exceeds `--hero-min` and the page scrolls naturally with zero clipping.

#### [Medium] Challenge 2 — `/unshared/` `Skip to tracklist` (`<a href="#tracks">`) leaves `document.activeElement` on `<body>`
- **Location**: `lib/suno-songs.js:216`, `concepts/hub.css:105-108`
- **Assumption challenged**: `<a class="skip-link skip-tracks" href="#tracks">Skip to tracklist</a>` moves focus to `#tracks` the same way `<a class="skip-link" href="#main">` moves focus to `<main id="main" tabindex="-1">`.
- **Empirical Observation (verbatim Chromium output on `/unshared/`)**:
  - `Skip to content` (`#main`): `{"activeTag":"MAIN","activeId":"main"}` (`tabindex="-1"` present).
  - `Skip to tracklist` (`#tracks`): `{"activeTag":"BODY","activeId":"","hash":"#tracks"}` (`tracksTabindex: null`).
  - Note: Pressing `Tab` again after Enter *does* move focus into `#tracks` (`"funerally yours"`) in Chromium via sequential focus navigation starting point, so keyboard users are not totally blocked, **but** programmatic focus drops to `<body>`, which breaks VoiceOver/Safari and older screen readers (the exact bug F14 fixed for `<main id="main">`).
- **Blast radius**: Screen reader users activating `Skip to tracklist` on Safari/VoiceOver or ATs checking `activeElement` do not land on `#tracks`.
- **Mitigation**: Add `tabindex="-1"` on `<ol class="tracks" id="tracks" tabindex="-1" aria-label="tracks">` in `lib/suno-songs.js:216` and `#tracks:focus, #tracks:focus-visible { outline: var(--outline-none); }` in `concepts/hub.css`.

#### [Medium] Challenge 3 — `/watching/` `<dialog id="scene">` `.is-review.is-no-still` keeps a massive empty black `.scene-still` void
- **Location**: `static/station.css:952-956, 1316-1327`
- **Assumption challenged**: Adding `.is-no-still` cleanly handles all posterless / broken-poster modal states.
- **Empirical Observation (verbatim Chromium output for Film 3: posterless + review, `classes: ["scene", "is-review", "is-no-still"]`)**:
  - Mobile (`390×844`): `.scene-still` height is **`388px`** (`46vh`), pushing `.scene-copy` down to **`top = 460px`** (over half the viewport is blank black space!).
  - Desktop (`1280×800`): `.scene-panel` retains `grid-template-columns: 1.15fr 0.85fr`, rendering an empty **`675px × 699px`** left column (`57%` of modal width) while compressing the review into `499px` on the right.
  - This same layout also triggers whenever a reviewed film's poster fails to load (`img.onerror` removes `#scene-img` and adds `.is-no-still`).
- **Blast radius**: Posterless or broken-poster reviewed films render mostly blank black space on mobile and desktop.
- **Mitigation**: Add `.scene.is-no-still .scene-still { display: none; }` and (inside `@media (min-width: 1024px)`) `.scene.is-review.is-no-still .scene-panel { grid-template-columns: minmax(0, 1fr); }` in `static/station.css`.

#### [Low] Challenge 4 — `/watching/` No-JS (`javaScriptEnabled: false`) desktop CSS specificity mismatch on `.film:first-child`
- **Location**: `static/station.css:1274-1301, 1482-1503`
- **Empirical Observation (`Probe2-NoJS-desktop` at `1280×800`)**:
  - `@media (min-width: 1024px) .film:first-child .film-open` (specificity `(0,3,0)`) overrides `html[data-js="off"] .film-open` (specificity `(0,2,1)`).
  - Film 0 renders as `display: grid; align-items: end; height: 127px; nameFontSize: 52.8px`, while Films 1–11 render as `display: flex; align-items: center; height: 44px; nameFontSize: 18.864px`.
  - Still readable, clickable, zero empty `<img>` boxes, `0px` horizontal overflow — purely a visual/layout inconsistency compared to `html[data-posters="off"]` (`station.css:1440-1466`).
- **Mitigation**: Match `html[data-posters="off"]` selector specificity (`html[data-js="off"] .film .film-open, html[data-js="off"] .film:first-child .film-open` and `.name`).

#### [Low] Challenge 5 — `.poster-switch` hit height is `43.6px` (`1280×800`) / `43.9px` (`667×375`)
- **Location**: `site/tokens.css:114-115`, `static/station.css:610-620`
- **Empirical Observation**: `.poster-switch` height is `44.1px` at `320×568` and `390×844`, `43.9px` at `667×375`, and `43.6px` at `1280×800` (because `--hit-pad` subtracts `--space-phone-row`, up to `2.46px`, while `.poster-track` border adds `2px`). Easily clears WCAG 2.5.8 AA (`>= 24px`), misses the `44px` touch-floor token by `0.4px` on wide viewports.

#### [Low] Challenge 6 — `birds1` `@media (max-height: 520px)` uses `px`, collapsing `.stage` to `4px` at `320×521` @ 200% zoom
- **Location**: `concepts/birds1/birds1.css:299-310`
- **Empirical Observation**: All 6 dispatched viewports passed (`320×568@200%` has `stageH: 51px`, `bodyScrollH === 568`, zero clipping; `667×375` has `overflow-y: auto`, `stageH: 224px`). However, at `320×521` (1px above `max-height: 520px`) with `200%` text zoom, `body` remains `overflow: hidden` and `.stage` shrinks to `4px` tall. Using `@media (max-height: 32.5em)` instead of `520px` would automatically activate scrollable layout under 200% text zoom.

---

### Stress Test Results Matrix

| Probe Suite | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| **1. Streamed HTML Race** | Desktop `1280×800` chunked `/watching/` (120ms + 80ms delays after `<ol id="feed">`) | All 10 posters get `src`, `naturalWidth > 0`, `.is-in`, `opacity: 1` | 10/10 promoted, loaded, `.is-in`, `opacity: 1` | **PASS** |
| **1. Streamed HTML Race** | Phone `390×844` chunked `/watching/` + scroll | All 10 get `src`; loaded posters fade to `opacity: 1` | 10/10 `src` assigned; all loaded have `.is-in`, `opacity: 1` | **PASS** |
| **1. Streamed HTML Race** | Chunked `/watching/` with `mattdoes-posters=off` | Zero `src` attributes assigned | `data-posters="off"`, `0` `src` attrs | **PASS** |
| **2. No-JS (`javaScriptEnabled: false`)** | `/watching/` desktop & phone | `.poster-controls` hidden, 0 visible `<img>`, readable clickable links `>= 44px`, 0px overflow | Controls `display: none`, 0 visible `<img>`, all 12 links clickable `>= 44px`, 0px overflow *(Low: desktop `.film:first-child` uses `grid` + `52.8px` title)* | **PASS** (with Low note) |
| **2. No-JS (`javaScriptEnabled: false`)** | `/`, `/unshared/`, `/404.html` desktop & phone | Clean layout, 0px overflow, 0 `.ether-veil` | All 6 checks `overflowX: 0`, `veiled: 0`, headings & links visible | **PASS** |
| **3. `<dialog id="scene">`** | Film A (poster + long review) → Film B (posterless, no review) | No stale `#scene-img`/`width`/`height`; `.is-no-still` keeps `#scene-title` & `#scene-year` visible | `imgExists: false`, `is-no-still`, title `286×32px` (`clip-path: none`), year `286×28px` (`display: block`) | **PASS** |
| **3. `<dialog id="scene">`** | Broken full poster (`route.abort()` on full only) | Falls back to thumb, removes stale `width`/`height` | `src: film2-thumb.jpg`, `naturalWidth: 2`, no `width`/`height` attrs | **PASS** |
| **3. `<dialog id="scene">`** | Broken full + thumb (`route.abort()` on both) | Removes broken `<img>`, adds `.is-no-still`, shows title/year | `hasImg: false`, `hasNoStill: true`, title `397×32px`, year `397×28px` | **PASS** |
| **3. `<dialog id="scene">`** | Native `dialog.close()` without `cancel` (`closedby="any"`) | `dialog.hidden === true`, `aria-expanded === 'false'`, focus restored | `dlgOpen: false`, `dlgHidden: true`, `ariaExpanded: 'false'`, `focusRestored: true` | **PASS** |
| **3. `<dialog id="scene">`** | `ArrowLeft`/`ArrowRight` stepping (fresh history + boundaries) | Steps films, `history.length` unchanged (`replaceState`), `#scene-link` contextual `aria-label` & `>= 44px` | `h0: 2 → h1: 3`, stays `3` across all arrows + boundaries, `aria-label: "<Title> on letterboxd"`, `linkH: 44px` | **PASS** |
| **3. `<dialog id="scene">`** | Mobile `.scene-close` bg & desktop long review scroll | Opaque black bg; `.scene-copy` scrolls without clipping `#scene-title` | Mobile bg `rgb(0, 0, 0)` (`76×48px`); desktop `scrollHeight: 3157`, `titleTop: 62 === copyTop: 62`, scrolls to `#scene-link` | **PASS** |
| **3. `<dialog id="scene">`** | Posterless film WITH review (`.is-review.is-no-still`) | Clean layout without giant empty `.scene-still` void | Mobile `.scene-still` is `388px` blank void (`copyTop: 460`); desktop `675×699px` blank left column | **FAIL (Medium)** |
| **4. Toggles / Overscroll / Scrollbar** | Posters off & on toggle | `.layout-live` announces both, `[data-axis-toggle]` gets `aria-disabled="true"` & `cursor: not-allowed`, accurate `aria-label` | Announces `"posters off, layout down"` & `"posters on, layout across"`, `aria-disabled="true"`, `cursor: not-allowed`, disabled click is no-op | **PASS** |
| **4. Toggles / Overscroll / Scrollbar** | Desktop `1280×800` vs Phone `390×600` bottom overscroll | Desktop stays 6-col `grid`; mobile switches to `down` | Desktop `grid → grid`, `axisAttr: null`; Mobile switches to `down` + announces `"layout down"` | **PASS** |
| **4. Toggles / Overscroll / Scrollbar** | Narrow fine-pointer `768×800` scrollbar | Thin horizontal scrollbar on `.feed` | `scrollbarWidth: "thin"`, `overflowX: "auto"` | **PASS** |
| **5. Reflow & Clipping** | Home (`/`) `320×568` @ 200% zoom (`font-size: 32px`) | Zero silent clipping inside `.hero-pin { overflow: clip }` | **`.hero .verb` clipped at `top: -22px`** (with real `"Dune: Part Three"` + spell answer) and **`top: -166px, bottom: -32px`** (with 50-char title + longest spell answer) | **FAIL (High)** |
| **5. Reflow & Clipping** | Home (`/`) `320×568`, `390×844`, `667×375`, `1280×800` (100%) & `1280×800` (200%) | Zero clipping, targets `>= 24px` (44px) | All passed (`0` issues, targets `44px`–`88px`) | **PASS** |
| **5. Reflow & Clipping** | `birds1` all 6 dispatched viewports (`320×568`..`1280×800`, 100% & 200%) | Zero clipping, `#play`/`#volume`/`.home` `>= 44px`, `#field` > 0 | All 6 passed (`667×375` scrolls with `stageH: 224px`; `320×568@200%` `stageH: 51px`, `bar` unclipped). *(Low: `320×521@200%` collapses `stageH` to `4px`)* | **PASS** (with Low note) |
| **5. Reflow & Clipping** | `/watching/` `posters=off` `.film-open`, `.scene-source a`, `.scene-close` across all 6 viewports | Zero clipping, `>= 44px` | All passed (`>= 44px` across all 6 viewports). *(Low: `.poster-switch` is `43.6px`–`43.9px` at `667×375` & `1280×800` 100%)* | **PASS** (with Low note) |
| **6. `/unshared/`** | `Skip to tracklist` focus visibility & target focus | Appears on focus and moves focus to `#tracks` | Appears on focus (`clip-path: none`, `210×44px`), hash `#tracks`, next Tab enters `#tracks`, **but `document.activeElement` is `BODY` (`#tracks` lacks `tabindex="-1"`)** | **FAIL (Medium)** |
| **6. `/unshared/`** | Favicon, 24 tile `title` attrs, `.album-tile:focus-visible` non-occlusion | Favicon present, 24/24 titles, `z-index: 2` violet inset ring non-occluded | `/favicon.svg` present, 24/24 titles, `z-index: 2`, `3px solid rgb(169, 155, 255)`, `outline-offset: -3px`, `elementFromPoint` confirms non-occlusion | **PASS** |
| **6. `/unshared/`** | `.ether-veil` keyboard `focusin` reveal | Reveals immediately without IntersectionObserver scroll | Offscreen veiled `<li>` `opacity: 0 → 1` and `.ether-veil` removed on `focus({ preventScroll: true })` | **PASS** |
| **6. `/404.html`** | Recovery `<nav aria-label="verbs">` & `.sign a` hover/focus underline | Links to `/` & `/watching/`, never `/unshared/`; underline on hover & focus-visible | Links `/` & `/watching/` (`44px`), zero `unshared` in HTML, `.sign a` `none → underline` on hover & keyboard focus | **PASS** |

---

## 2. Logic Chain

1. In `static/hero.css`, `.hero-pin` (`position: absolute; inset: 0; overflow: clip`) constrains its height strictly to `.hero` (`min-height: var(--hero-min)` = `20rem`), while `.hero-prompt` is `position: absolute; bottom: 0` (out of normal flow). At `320×568` with `200%` text zoom (`32px` root), `--hero-min` is `640px`, whereas `.hero-prompt` grows to `666px`–`710px+` (even with the real production title `"Dune: Part Three"`). Consequently, `.hero-prompt` overflows upward past `y = 0` and `.hero .verb` is silently clipped by `overflow: clip` (Observation: Challenge 1).
2. In `lib/suno-songs.js:216`, `<ol class="tracks" id="tracks">` omits `tabindex="-1"` despite `<main id="main" tabindex="-1">` using it for the top skip link. Activating `<a href="#tracks">` in Chromium leaves `document.activeElement` as `<body>` (Observation: Challenge 2).
3. In `static/station.css`, `.scene.is-no-still` overrides title/year visibility inside `.is-still`, but never hides `.scene-still` or collapses `.scene.is-review .scene-panel` to a single column, leaving a `388px`-tall mobile void and a `675×699px` desktop left column void whenever a reviewed film has no poster or its poster fails `onerror` (Observation: Challenge 3).
4. All other core mechanisms (`poster-prefs.js` streaming `MutationObserver` + `DOMContentLoaded` + `data-js="off"`, `station.js` `close` + `onerror` + `ArrowLeft`/`ArrowRight` `replaceState`, `ether.js` `focusin`, `birds1` landscape reflow, `/404.html` nav) were empirically verified in headless Chromium and passed cleanly.

---

## 3. Caveats & Unchallenged Areas

### Unchallenged Areas
- **Real mobile touch gestures (`TouchEvent` / iOS Safari momentum scrolling)**: Overscroll on narrow viewports was probed via synthetic `WheelEvent` dispatch in headless Chromium; native touch drag (`touchstart`/`touchmove`/`touchend`) and iOS Safari rubber-banding were not empirically exercised.
- **Live external CDN latency & real `media.mattdoes.online` image bytes**: Poster images in the isolated probes were fulfilled via `page.route('https://media.mattdoes.online/**')` with a local valid PNG buffer to isolate the test harness from sandbox ORB/network variance.
- **Non-Chromium engines & real Assistive Technology speech**: Safari/WebKit, Firefox/Gecko, VoiceOver, NVDA, and JAWS were not run in this Linux sandbox; focus/ARIA behavior was verified via Chromium DOM/computed-style inspection.
- **Asset budget impact of recommended fixes**: Recommended mitigations were not applied (review-only); Worker 1's current bundle sits at `34 KB / 34 KB` JS and `34.9 KB / 35 KB` CSS, so any CSS fixes for Challenges 1–4 will need to fit within the `~0.1 KB` remaining CSS budget (or reclaim equivalent bytes).

---

## 4. Conclusion

**Verdict: `FAIL`**

Do **not** approve M1 Iteration 1 until Worker 1 resolves at minimum:
1. **[High]** Fix `.hero-pin` / `.hero-prompt` vertical clipping on `/` at `320×568` + `200%` text zoom (`static/hero.css`), and add a Playwright bounding-box regression check asserting `.hero .verb` is not clipped above `.hero-pin` at `320×568` with `html { font-size: 32px }` and populated `.spell-out`.
2. **[Medium]** Add `tabindex="-1"` on `<ol class="tracks" id="tracks">` (`lib/suno-songs.js:216`) + focus outline suppression (`concepts/hub.css`) so `Skip to tracklist` programmatically moves focus to `#tracks`.
3. **[Medium]** Hide `.scene-still` and collapse `.scene.is-review .scene-panel` to 1 column when `.scene.is-no-still` is active (`static/station.css`).

Recommended low-severity cleanups if CSS budget permits:
- Match `.film:first-child` specificity inside `html[data-js="off"]` (`static/station.css`).
- Adjust `--hit-pad` / `.poster-switch` padding so desktop height is `>= 44.0px` (currently `43.6px`).
- Switch `birds1.css` `@media (max-height: 520px)` to `@media (max-height: 32.5em)` so 200% text zoom never squeezes `.stage` to `4px` around `521px` height.

---

## 5. Verification Method

To independently reproduce the three main failures without touching the repo working tree:
1. Build an isolated site into a temp dir `$TMP_DIR/out` via `emit({ distDir, siteUrl: 'https://mattdoes.online', watches, filmCount: 1428 })` from `lib/emit/index.js` (including a latest watch `"Dune: Part Three"` and a posterless reviewed film) and serve `$TMP_DIR/out` on `127.0.0.1` port `0`.
2. **Repro Challenge 1 (High)**: Open `/` in Playwright Chromium at `viewport: { width: 320, height: 568 }`, `reducedMotion: 'reduce'`, set `document.documentElement.style.fontSize = '32px'`, fill `.hero .spell input` with `'constellation'` and press `Enter`, then compare `document.querySelector('.hero .verb').getBoundingClientRect().top` against `document.querySelector('.hero-pin').getBoundingClientRect().top`. Expected after fix: `verb.top >= pin.top` (currently `-22 < 0`, and `-166 < 0` with a 50-char title).
3. **Repro Challenge 2 (Medium)**: Open `/unshared/`, press `Tab` until `.skip-tracks` is focused, press `Enter`, and inspect `document.activeElement.id`. Expected after fix: `'tracks'` (currently `''` / `BODY`).
4. **Repro Challenge 3 (Medium)**: Open `/watching/` at `390×844` and `1280×800`, click a posterless film with a non-empty `data-review`, and inspect `document.querySelector('#scene .scene-still').getBoundingClientRect()`. Expected after fix: `height === 0` (`display: none`) and single-column `.scene-copy` (currently `388px` tall on mobile and `675×699px` left column on desktop).
5. **Invalidation conditions**: Any fix to `static/hero.css`, `lib/suno-songs.js`, `concepts/hub.css`, or `static/station.css` must re-run both the existing project checks (`npm run check`, `npm run test:visual`, `npm run check:assets`) and the 3 repro checks above.
