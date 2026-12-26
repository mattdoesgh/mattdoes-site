# Handoff Report — Reviewer 2 (M1 Iteration 1: Deep & Adversarial Code Audit)

**Handoff Type**: Hard (Review complete)
**Verdict**: **`REQUEST_CHANGES`**
**Integrity Violations**: **None detected** (no hardcoded outputs, no facade logic, no weakened tests, no `AGENTS.md` rule bypasses).
**Overall Adversarial Risk Assessment**: **HIGH** (4 concrete Major functional/accessibility bugs found in new code paths that must be fixed before approval; overall architecture and implementation quality are strong).

---

## 1. Observation

### Build-Free Verification Results (Read-Only, `dist/` Untouched)
1. `npm run typecheck && npm run check:tokens && npm run test:fast` → **EXIT 0**:
   - `tsc -p site/tsconfig.json --noEmit`: 0 errors.
   - `node scripts/check-design-tokens.js`: `design tokens: colors, font families, and font sizes stay in site/tokens.css`.
   - `npm run test:fast`: **66 passed, 0 failed**.
2. `node --test test/home-ether.test.js test/poster-controls.test.js test/home-preview.test.js test/contrast.test.js` → **EXIT 0**: **30 passed, 0 failed**.
3. Direct read-only verification of `lib/design-tokens.js` (`inlineStaticTokens()` & `violationsInCss()`):
   - `inlineStaticTokens(tokens.css + station.css)` emits exactly **35** live custom properties in `:root` (1:1 with `LIVE_TOKENS`) and **0** unresolved live tokens (`--token` match is comment-only).
   - `inlineStaticTokens()` on `static/hero.css` and `static/ether.css`: `unmatched: []`.
   - `violationsInCss()` on `concepts/hub.css` and `concepts/birds1/birds1.css`: `[]` (0 raw color/font/radius/unknown-token violations).
4. Comment audit (`git diff -U0 | grep -E '^\+[[:space:]]*(\/\/|\/\*|\*)'`):
   - **0** added or modified comments reference a conversation, a person, or a past version.
5. `AGENTS.md` Home ether & data integrity audit across all 26 modified files:
   - Home (`/`) retains pure ether aesthetic (glyphs on black, no explanation, no flavor text, no numbering, no unfold/wipe animation).
   - `.hero .spell` adds `border-bottom: 2px solid transparent` in resting state and changes only `border-bottom-color` / `.spell-sign` colors on focus (zero layout shift or hover jump).
   - No watches, songs, or posters were invented.
   - Working tree remained completely unmodified (`git status --short` identical before and after review).

### Verified Defects (Exact Locations & Verbatim Evidence)

#### [Major] Finding 1 — Missing modifier-key guards hijack browser zoom (`Ctrl/Cmd + / - / 0`) and navigation (`Alt/Cmd + Arrow`) shortcuts
- **Where**:
  - `concepts/birds1/birds1.js:1359-1401`:
    ```js
    field.addEventListener('keydown', (event) => {
      if (event.key === '+' || event.key === '=') {
        setZoom(view.zoom * 1.04);
        ...
      } else if (event.key === '-' || event.key === '_') {
        ...
      } else if (event.key === 'ArrowLeft') {
        ...
      } else if (event.key === '0' || event.key === 'Home') {
        ...
      }
      event.preventDefault();
    ```
  - `static/station.js:223-238`:
    ```js
    listen(dialog, 'keydown', function (event) {
      var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      ...
      event.preventDefault();
    ```
- **Why**:
  - Neither handler checks `event.ctrlKey || event.metaKey || event.altKey`.
  - When `/unshared/birds1/` `#field` (which has `role="application"`) is focused, pressing **`Ctrl++`/`Cmd++`/`Ctrl+=`/`Cmd+=`**, **`Ctrl+-`/`Cmd+-`**, or newly added **`Ctrl+0`/`Cmd+0`** triggers `event.preventDefault()` and swallows native browser page zoom / zoom-reset shortcuts (directly interfering with WCAG 1.4.4 Resize Text). Likewise, **`Alt+ArrowLeft`/`Cmd+ArrowLeft`** and **`Alt+ArrowRight`/`Cmd+ArrowRight`** swallow browser Back/Forward navigation.
  - When `/watching/` `<dialog id="scene">` is open, pressing **`Alt+ArrowLeft`** (Windows/Linux Back) or **`Cmd+ArrowLeft`** (macOS Back) calls `event.preventDefault()` and steps to the previous film instead of navigating Back.
  - Note: Existing handlers in `static/station.js:19` and `static/hero.js:763` properly guard `event.metaKey || event.ctrlKey || event.altKey`.
- **Suggestion**:
  - Add `if (event.ctrlKey || event.metaKey || event.altKey) return;` at `concepts/birds1/birds1.js:1360`.
  - Add `if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;` at `static/station.js:224`.
  - Add unit/Playwright coverage verifying `Ctrl+0` / `Alt+ArrowLeft` are not prevented.

#### [Major] Finding 2 — Home `<h1>` `"matt does"` is sliced off at 62% height in `@media (forced-colors: active)`
- **Where**: `static/hero.css:71-79, 93-100, 377-395`
  ```css
  .hero-above {
    clip-path: inset(0 0 38% 0);
  }
  ...
  .hero[data-drawn] .hero-below,
  .hero[data-drawn] .hero-pin::after {
    display: none;
  }
  ...
  @media (forced-colors: active) {
    .hero-water {
      display: none;
    }

    .hero[data-drawn] .hero-word {
      color: CanvasText;
    }
  ```
- **Why**:
  - Once `hero.js` runs, it sets `data-drawn`, which hides `.hero-below` (`display: none`) because the canvas normally paints the full cut wordmark.
  - Under `@media (forced-colors: active)`, `.hero-water` is hidden (`display: none`) and `.hero[data-drawn] .hero-word` is restored to `CanvasText`, **but `.hero-above` retains `clip-path: inset(0 0 38% 0)`**.
  - As a result, the bottom 38% of the primary Home `<h1>` `"matt does"` is completely lopped off in Windows High Contrast / `forced-colors: active` mode. `test/visual/pages.spec.js:814-821` missed this because it only asserted `.hero-word` `color`, not `.hero-above` `clipPath`.
- **Suggestion**:
  - Inside `@media (forced-colors: active)` in `static/hero.css`, add:
    ```css
    .hero-above {
      clip-path: none;
    }
    .hero-below,
    .hero-pin::after {
      display: none;
    }
    ```
  - Update `test/visual/pages.spec.js` forced-colors smoke test to assert `getComputedStyle(document.querySelector('.hero-above')).clipPath === 'none'`.

#### [Major] Finding 3 — Contradictory `aria-pressed` + mutating `aria-label` on `/watching/` `posters` and `layout` toggles
- **Where**:
  - `site/render.js:466`:
    `data-posters-toggle aria-pressed="true" ... aria-label="posters on off: on"`
    `data-axis-toggle aria-pressed="false" ... aria-label="layout across down: across"`
  - `static/poster-prefs.js:142-151`:
    ```js
    if (postersBtn) {
      sa(postersBtn, 'aria-pressed', state.posters === 'on' ? 'true' : 'false');
      sa(postersBtn, 'aria-label', 'posters on off: ' + state.posters);
    }
    if (axisBtn) {
      var shown = state.posters === 'off' ? 'down' : state.axis;
      sa(axisBtn, 'aria-pressed', shown === 'down' ? 'true' : 'false');
      sa(axisBtn, 'aria-label', 'layout across down: ' + shown);
      toggleAttr(axisBtn, 'aria-disabled', state.posters === 'off' ? 'true' : '');
    }
    ```
- **Why**:
  - Per W3C WAI-ARIA APG (Button Pattern), a button must not simultaneously change its accessible name to convey state AND toggle `aria-pressed` — the exact anti-pattern the worker fixed on `birds1` `#play` (`test/accessibility.test.js:71`: `'dynamic play/stop label must not also toggle aria-pressed'`).
  - Currently, screen readers announce:
    - `"posters on off: off, toggle button, not pressed"` (ambiguous double-negation)
    - `"layout across down: across, toggle button, not pressed"` (contradictory: `"across"` is active, yet announced as `"not pressed"`)
- **Suggestion**:
  - Remove `aria-pressed` from `[data-posters-toggle]` and `[data-axis-toggle]` in `site/render.js:466` and `static/poster-prefs.js:143,148`, keeping the unambiguous dynamic `aria-label` (`posters on off: on|off`, `layout across down: across|down` — starting with the exact visible words for WCAG 2.5.3 Label in Name) and `.layout-live` announcements. Update `test/poster-controls.test.js` and `test/visual/pages.spec.js` to assert `hasAttribute('aria-pressed') === false` alongside the dynamic `aria-label` and `.layout-live` announcements. (Bonus: frees JS bytes in `poster-prefs.js` where `total JS` is currently at `34.0 / 34.0 KB`.)

#### [Major] Finding 4 — Dead `.album-tile:hover` box-shadow on `/unshared/` due to CSS specificity override
- **Where**: `concepts/hub.css:165-174` vs `concepts/hub.css:449-455`
  ```css
  /* line 165 — specificity (0,2,0) */
  @media (hover: hover) {
    .album-tile:hover {
      z-index: 1;
      box-shadow: inset 0 0 0 2px var(--violet);
    }
  ...
  /* line 449 — specificity (0,2,1), later in source order */
  body[data-polarity="ether"] .album-tile {
    box-shadow: inset 0 0 0 1px var(--rule);
  }
  ```
- **Why**:
  - `/unshared/` unconditionally renders `<body data-polarity="ether">` (`concepts/hub.js:44`).
  - Because `body[data-polarity="ether"] .album-tile` (`0,2,1`) has higher specificity and appears later than `.album-tile:hover` (`0,2,0`), the violet hover frame is completely overridden and never renders on `/unshared/`. (The worker caught this exact specificity clash for `:focus-visible` at line 453, but missed `:hover`.)
- **Suggestion**:
  - Add `body[data-polarity="ether"] .album-tile:hover { box-shadow: inset 0 0 0 2px var(--violet); }` inside `@media (hover: hover)` **before** `body[data-polarity="ether"] .album-tile:focus-visible` (lines 453-455) so hover displays the violet frame while keyboard `:focus-visible` still wins when both hovered and focused.

#### [Minor] Finding 5 — `<dialog id="scene">` stale async `img.onerror` race, silent Arrow stepping for screen readers, & scrollTop carry-over
- **Where**: `static/station.js:103-125, 171-181, 223-238`
- **Why**:
  1. In `sceneImg()` (`station.js:104-122`), if Film A's `<img>` fails to load after the user steps to Film B (`prev.remove()`), Film A's `onerror` closure still fires and executes `dialog.classList.add('is-no-still')` and `yearEl.hidden = !yearEl.textContent` on Film B's dialog. Fix: clear `prev.onerror = null` before `prev.remove()` (or guard `if (byId('scene-img') !== img) return;`).
  2. When stepping films with `ArrowLeft`/`ArrowRight` while `closeBtn` already holds focus, `openScene(next, false)` calls `closeBtn.focus()` (a no-op), and `.layout-live` sits outside the modal `<dialog>` (top-layer makes siblings inert), so screen readers get no announcement of the newly displayed film title.
  3. Stepping from a scrolled review to another reviewed film leaves `.scene-copy.scrollTop` at the previous scroll offset.

#### [Minor] Finding 6 — Small polish items & tight asset-budget margin
- **Where**:
  - `concepts/birds1/birds1.js:229, 257`: `ctx.resume().catch` calls `stop()` (which announces `'sound stopped'`) immediately before `announce('audio unavailable')`; calling `stop(true)` avoids the double write.
  - `static/station.css:1499`: `html[data-js="off"] .film-open` (`0,2,1`) has lower specificity than desktop `.film:first-child .film-open` (`0,3,0` at line 1274), so desktop no-JS leaves the first row in `display: grid` with hero title sizing while rows 2..N use flex/meta sizing. Adding `html[data-js="off"] .film:first-child .film-open { display: flex; ... }` makes all desktop no-JS rows consistent.
  - `lib/suno-songs.js:216`: Adding `tabindex="-1"` to `<ol class="tracks" id="tracks" aria-label="tracks">` (plus `#tracks:focus { outline: var(--outline-none); }` in `hub.css`) ensures `"Skip to tracklist"` reliably moves focus across Safari/WebKit as well as Chromium/Firefox.
  - `static/hero.css:225-229`: `.hero .preview a { display: inline-flex; align-items: center; min-height: var(--hit-setting); }` makes `<a>` an atomic inline-flex box; if an unusually long film title wraps on a 320px phone, `// ` orphans on line 1 above the link.
  - **Budget headroom caution**: Worker handoff reports `total JS 34 KB / 34 KB` and `total CSS 34.9 KB / 35 KB`. Fixing Findings 1–4 is net byte-neutral or net-negative (removing `aria-pressed` saves bytes in `poster-prefs.js`, offsetting the modifier guards in `station.js` and `clip-path: none` in `hero.css`; `birds1.js` and `hub.css` are outside `asset-budget.json`).

---

## 2. Logic Chain

1. Independent execution of `npm run typecheck`, `npm run check:tokens`, `npm run test:fast` (66/66), and the build-free modified unit tests (30/30) plus direct verification of `inlineStaticTokens()` and `violationsInCss()` confirms the build-free codebase is type-clean, token-clean, and free of any weakened tests or integrity violations.
2. Line-by-line diff audit of all 26 modified files confirmed strong execution on F1–F15 overall: polarity focus rings (`station.css` via `inlineStaticTokens` + `concepts/` via `var(--line-thick) solid var(--focus)`), `--veil`/`--rule-control` contrast, Home keystroke-hijack removal & Escape handling, `birds1` keyboard/audio/reflow support, `/watching/` streamed HTML `MutationObserver` & `data-js="off"` fallback, `ether.js` `focusin`/reduced-motion unveil, `static/_headers` Early Hints scoping, and hardened Playwright/axe specs.
3. Adversarial stress-testing of the new event listeners, media queries, ARIA attributes, and CSS cascade uncovered 4 concrete, reproducible Major defects (Findings 1–4):
   - Unchecked modifier keys in `birds1.js:1359` and `station.js:223` hijack universal browser zoom (`Ctrl/Cmd + / - / 0`) and Back/Forward (`Alt/Cmd + Arrow`) shortcuts.
   - Missing `.hero-above { clip-path: none; }` in `static/hero.css:377` leaves `"matt does"` horizontally truncated at 62% height under `forced-colors: active`.
   - Keeping `aria-pressed` alongside mutating `aria-label` in `site/render.js:466` & `static/poster-prefs.js:143-149` violates WAI-ARIA APG and announces contradictory state (`"layout across down: across, toggle button, not pressed"`).
   - Specificity override at `concepts/hub.css:449` kills the newly added `.album-tile:hover` border at `concepts/hub.css:166`.
4. Because Findings 1–4 directly affect WCAG 1.4.4 (zoom shortcut), Forced Colors readability, ARIA name/state semantics, and shipped hover affordance, the correct verdict is **`REQUEST_CHANGES`**.

---

## 3. Caveats

- Per Wave Isolation rules, Reviewer 2 did **not** run `npm run build`, `npm run build:offline`, `npm run lint`, `npm run check:assets`, `npm run test:visual`, or a live Pages preview (these write to `dist/` and are owned by Reviewer 1). All runtime/layout/asset-budget verification in `dist/` is deferred to Reviewer 1's report.
- `test/accessibility.test.js` and `test/headers-golden.test.js` read `dist/` and were audited statically via full diff inspection rather than executed by Reviewer 2.

---

## 4. Conclusion

**Verdict: `REQUEST_CHANGES`**

The M1 Iteration 1 implementation is genuine, thorough, `AGENTS.md`-compliant, and free of integrity violations, with strong test hardening. Before approval, please address the **4 Major findings** (and consider Minor Findings 5–6):
1. **Modifier guards (`concepts/birds1/birds1.js:1360`, `static/station.js:224`)**: Bail out when `ctrlKey || metaKey || altKey` (and `shiftKey` in `station.js`) is held so browser zoom (`Ctrl/Cmd + / - / 0`) and Back/Forward (`Alt/Cmd + Arrow`) are never hijacked.
2. **Home `forced-colors: active` wordmark (`static/hero.css:377-395`)**: Reset `.hero-above { clip-path: none; }` and hide `.hero-below, .hero-pin::after` so `"matt does"` is not sliced off at 62% height; assert `clipPath === 'none'` in `test/visual/pages.spec.js`.
3. **`/watching/` toggle ARIA (`site/render.js:466`, `static/poster-prefs.js:142-151`)**: Remove contradictory `aria-pressed` while keeping dynamic `aria-label` (`posters on off: on|off`, `layout across down: across|down`) and `.layout-live` announcements; update `test/poster-controls.test.js` & `test/visual/pages.spec.js`.
4. **`/unshared/` `.album-tile:hover` specificity (`concepts/hub.css:165-174, 449-455`)**: Add `body[data-polarity="ether"] .album-tile:hover` inside `@media (hover: hover)` before `:focus-visible` so the violet hover frame actually renders.

---

## 5. Verification Method

After the worker applies fixes, independently verify from `/home/antigravity/mattdoesgh/mattdoes-site`:
1. Inspect exact patched lines in `concepts/birds1/birds1.js`, `static/station.js`, `static/hero.css`, `site/render.js`, `static/poster-prefs.js`, `concepts/hub.css`, and updated tests.
2. Run build-free gates:
   ```bash
   npm run typecheck && npm run check:tokens && npm run test:fast
   node --test test/home-ether.test.js test/poster-controls.test.js test/home-preview.test.js test/contrast.test.js
   ```
3. Run full build, budget, HTML lint, unit, and Playwright visual/a11y gates (in a single-writer wave):
   ```bash
   npm run build:offline && npm run lint && npm run check:assets && npm run test:visual
   node --test $(ls test/*.test.js | grep -v secrets-history.test.js)
   ```
   Confirm `total JS <= 34 KB`, `total CSS <= 35 KB`, 0 axe violations, and new assertions covering:
   - `Ctrl+0` / `Alt+ArrowLeft` not prevented on `birds1` `#field` and `/watching/` `#scene`
   - `.hero-above` computed `clipPath === 'none'` under `forced-colors: active`
   - `[data-posters-toggle]` / `[data-axis-toggle]` have no `aria-pressed` alongside dynamic `aria-label`
   - `.album-tile:hover` computed `box-shadow` renders violet (`rgb(169, 155, 255)`) on `/unshared/`
4. **Invalidation conditions**: Any further edit to `static/`, `site/`, `concepts/`, or `lib/` requires re-running steps 2–3.
