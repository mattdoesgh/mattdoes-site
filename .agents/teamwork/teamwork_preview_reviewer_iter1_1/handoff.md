# Review & Adversarial Challenge Handoff — M1 Iteration 1

**Handoff Type**: Hard (Task complete)  
**Reviewer**: Reviewer 1 (`teamwork_preview_reviewer_iter1_1`, primary full-suite wave verifier)  
**Target Reviewed**: Worker 1 (`teamwork_preview_worker_iter1`) — 26 modified files implementing F1–F15

---

## Review Summary

**Verdict**: **`REQUEST_CHANGES`**  
**Integrity Check**: **PASS** (Zero integrity violations: no hardcoded outputs, no dummy implementations, no weakened assertions, no modified budget/repo-rule/secrets-history files, zero invented watches/songs/posters, full compliance with `AGENTS.md` Home ether aesthetic and comment policy.)

All independent build, lint, asset-budget, design-token, unit, Playwright visual/axe, and live non-fixture preview gates **passed**. However, adversarial code review surfaced **2 concrete keyboard-shortcut hijack bugs** introduced by the new `keydown` handlers (blocking browser zoom `Ctrl+0`/`Ctrl++`/`Ctrl+-` and browser Back `Alt+ArrowLeft`/`Cmd+ArrowLeft`), plus **1 minor automated-check gap** from F15 (`concepts/*.css` token compliance check) and **3 minor polish/risk observations**. All fixes are small and surgical.

---

## 1. Observation

### Independent Command Verification (Verbatim Results)
1. **Typecheck, offline build, HTML lint, asset budget, design tokens, fast unit suite**:
   - Command: `npm run typecheck && npm run build:offline && npm run lint && npm run check:assets && npm run check:tokens && npm run test:fast`
   - Result: **EXIT 0**
     - `tsc -p site/tsconfig.json --noEmit`: 0 errors
     - `html-validate "dist/**/*.html"`: 0 errors, 0 warnings
     - `check:assets`:
       ```
       station.35c4c038.css                 26.4 KB  (27,009 B)
       hero.cb780c69.js                       19 KB  (19,485 B)
       ether.37f6355b.js                     5.9 KB  ( 6,078 B)
       hero.5e813df5.css                     5.2 KB  ( 5,348 B)
       poster-prefs.0bbfda4f.js              5.2 KB  ( 5,348 B)
       station.b17f5ee4.js                   3.9 KB  ( 4,020 B)
       ether.a7bcb1a1.css                    3.4 KB  ( 3,499 B)
       total JS 34 KB · total CSS 35 KB
       ✓ asset budget OK
       ```
       *(Note: Worker 1's handoff reported `ether.css 3.3 KB` / `total CSS 34.9 KB`; our fresh build measured `3.4 KB` / `35 KB`, which still passes `asset-budget.json` `<= 35 KB` with 0.0 KB rounded headroom.)*
     - `check:tokens`: `design tokens: colors, font families, and font sizes stay in site/tokens.css`
     - `test:fast`: **66 passed, 0 failed**
2. **Full unit suite & `secrets-history.test.js` audit**:
   - Command: `node --test $(ls test/*.test.js | grep -v secrets-history.test.js)` → **EXIT 0** (**152 passed, 0 failed**).
   - `git rev-parse --is-shallow-repository` → `true`.
   - `git diff -- test/secrets-history.test.js` → empty (file unmodified).
   - `node --test test/secrets-history.test.js` → **EXIT 1** solely at `test/secrets-history.test.js:48`: `AssertionError: secret history cannot be scanned from a shallow clone ('true' !== 'false')`.
3. **Full Playwright visual & axe suite**:
   - Command: `npm run test:visual` → **EXIT 0** (**41 passed, 11 viewport-scoped skips, 0 failed**, `59.5s`), including all 16 zero-violation desktop + phone axe scans (all WCAG A/AA impacts including moderate/minor).
4. **Live non-fixture production build & real Chromium preview verification**:
   - Command: `npm run build` → **EXIT 0** (`10 recent watches`, `posters: reusing 10 already on the media host`, `dist: 1590 KB`, `unshared: published`).
   - Verified `dist/watching/index.html` contains 10 real Letterboxd watches (`Dune: Part Three`, `Warm Bodies`, `Ruby Sparks`, `You Can See Everything`, `Godzilla Minus Zero` ×2, `Palm Springs`, `La Bola Negra`, `10 Things I Hate About You`, `Halloween`) and 18 unique `https://media.mattdoes.online/posters/*.jpg` URLs (9 grid + 9 scene stills); direct Node `fetch()` confirmed **18/18 returned HTTP 200 `image/jpeg` (> 1 KB)**.
   - Verified `dist/_headers` CSP (`script-src-attr 'none'`, `style-src-attr 'none'`, `img-src 'self' https://media.mattdoes.online data:`) and Early Hints (`/watching/` preloads hashed `poster-prefs.0bbfda4f.js`; `/*/` no longer preloads `Anton-latin.woff2` or `poster-prefs.js`).
   - Served live `dist/` on ephemeral `127.0.0.1` with real `dist/_headers` CSP and inspected in Playwright Chromium across Desktop (`1280×800`) and Phone (`390×844`) for all 5 routes (`/`, `/watching/`, `/unshared/`, `/unshared/birds1/`, `/404.html`):
     - Desktop: `0px` overflow, `0` axe violations, `0` runtime/console errors, Home preview `"Dune: Part Three *****"`, `/watching/` `10/10` real posters loaded, `/unshared/` `24/24` real covers loaded.
     - Phone: `0px` overflow, `0` axe violations, `0` runtime/console errors, `/watching/` `10/10` posters promoted (`7` eager/in-viewport loaded, `3` lazy offscreen), `/unshared/` `24/24` real covers loaded.
   - Server shut down cleanly and `dist/` restored via `npm run build:offline`.
5. **Code, Built CSS & `AGENTS.md` Audit**:
   - Verified `dist/station.35c4c038.css` expands `--outline-focus` to `3px solid var(--focus)` and preserves live polarity `--focus` (`#f7c8d8`, `#000`, `#a99bff`); `dist/unshared/hub.css` and `dist/unshared/birds1/birds1.css` use `outline: var(--line-thick) solid var(--focus)`.
   - Audited all added comments (`git diff | grep -E '^\+.*(//|/\*|\*/)'`) — 100% compliant with `AGENTS.md` comment rule.
   - Independently ran `violationsInCss` on `concepts/hub.css` and `concepts/birds1/birds1.css` → `[]` (0 violations).

---

## Findings

### [Major] Finding 1 — Browser zoom & navigation shortcuts hijacked on `birds1` `#field`
- **What**: The new `keydown` handler on `#field` (`<canvas role="application">`) does not check modifier keys (`event.ctrlKey || event.metaKey || event.altKey`) before handling `+`/`=`/`-`/`_`, `0`/`Home`, and `Arrow*` and calling `event.preventDefault()`.
- **Where**: `concepts/birds1/birds1.js:1359-1400`
- **Why**: While `#field` is focused, low-vision and keyboard users cannot use standard browser zoom (`Ctrl++`/`Ctrl+-`/`Cmd++`/`Cmd+-`), browser zoom reset (`Ctrl+0`/`Cmd+0`), or browser Back/Forward (`Alt+ArrowLeft`/`Alt+ArrowRight`/`Cmd+ArrowLeft`). This undermines WCAG 1.4.4 (Resize Text) and standard keyboard navigation.
- **Suggestion**: Guard the handler at line 1360 with `if (event.ctrlKey || event.metaKey || event.altKey) return;` (before matching any key), and add a Playwright assertion verifying `Control+0` / `Alt+ArrowLeft` are not hijacked. (`concepts/birds1/birds1.js` is not in the top-level `dist/*.js` asset budget.)

### [Major] Finding 2 — Browser Back shortcut (`Alt+ArrowLeft` / `Cmd+ArrowLeft`) hijacked inside `/watching/` `#scene` dialog
- **What**: The new `keydown` listener on `<dialog id="scene">` steps films on `ArrowLeft`/`ArrowRight` without checking modifier keys.
- **Where**: `static/station.js:223-238`
- **Why**: Pressing `Alt+ArrowLeft` (Linux/Windows) or `Meta+ArrowLeft` (macOS) to navigate Back while `#scene` is open instead steps to the previous film and calls `event.preventDefault()`, preventing the browser Back action that `popstate` is wired to handle.
- **Suggestion**: Add `if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;` (or `if (!step || event.altKey || event.ctrlKey || event.metaKey) return;`) at line 225. **Budget note**: `dist/station.*.js` is currently `4,020 B` (`3.926 KB`, 24 B below `4.0 KB` with `total JS 34.0/34 KB`), so check `npm run check:assets` and keep `station.js <= 4,044 B` (e.g., `var e = event; if (e.altKey || e.ctrlKey || e.metaKey) return;` or fold a small local helper if needed).

### [Major] Finding 3 — F15 automated-check coverage gap for `concepts/*.css` token compliance
- **What**: `PROJECT.md` F15 specifies adding `concepts/*.css` token compliance to automated checks. Currently `lib/design-tokens.js:339` (`findTokenViolations`) only scans `['static', 'site']`, and `test/contrast.test.js:127-131` only checks dynamic `--focus` usage in `concepts/`, not full `violationsInCss` compliance.
- **Where**: `test/contrast.test.js:106-132` (or `test/design-tokens.test.js`)
- **Why**: Per `AGENTS.md` ("A new rule belongs in a check") and `PROJECT.md` Interface Contracts, future edits to `concepts/hub.css` or `concepts/birds1/birds1.css` could reintroduce raw colors/fonts/sizes without failing `npm run check`.
- **Suggestion**: Add an assertion in `test/contrast.test.js` (or `test/design-tokens.test.js`) running `violationsInCss` against `concepts/hub.css` and `concepts/birds1/birds1.css` (already verified to return `[]`).

### [Minor] Finding 4 — Double live-region mutation on `birds1` audio `resume()` failure
- **What**: `audio.ctx.resume().catch(...)` calls `stop()` (which announces `'sound stopped'`) immediately before `announce('audio unavailable')`.
- **Where**: `concepts/birds1/birds1.js:227-232` and `concepts/birds1/birds1.js:255-260`
- **Why**: `stop(true)` was added specifically to suppress `'sound stopped'`; using `stop(true)` avoids firing two back-to-back mutations on `#status[aria-live="polite"]`.
- **Suggestion**: Replace `stop();` with `stop(true);` in both `resume().catch(...)` callbacks.

### [Minor] Finding 5 — Desktop no-JS first film specificity (`static/station.css`)
- **What**: At desktop widths (`>= 1024px`) with JS disabled (`html[data-js="off"]`), `.film:first-child .film-open` (`static/station.css:1274`, specificity `0,3,0`) beats `html[data-js="off"] .film-open` (`static/station.css:1499`, specificity `0,2,1`), leaving film #1 in `display: grid; align-items: end` instead of `display: flex; align-items: center`.
- **Where**: `static/station.css:1274-1279` vs `static/station.css:1499-1503`
- **Why**: Still readable and meets 44px `min-height`, so low impact, though aligning film #1 consistently with films #2–10 is cleaner if CSS byte budget permits (`station.css` has ~75 B margin before `26.5 KB`).
- **Suggestion**: Optional: use `html[data-js="off"] .film .film-open, html[data-js="off"] .film:first-child .film-open { display: flex; flex-direction: row; align-items: center; min-height: var(--hit-setting); }` only if `npm run check:assets` stays `<= 35 KB`.

### [Minor] Finding 6 — Zero rounded headroom in `asset-budget.json` & minor handoff metric drift
- **What**: Current built assets sit at exact budget limits (`hero.js` `19,485 B` = `19.0/19 KB`, 22 B margin; `total JS 34/34 KB`; `total CSS 35/35 KB` with `ether.css` `3,499 B` = `3.4 KB` vs Worker 1's reported `3.3 KB` / `34.9 KB`).
- **Where**: `dist/hero.*.js`, `dist/station.*.js`, `dist/ether.*.css`
- **Why**: Any future 25-byte edit in `hero.js`, `station.js`, or `ether.css` will trip `check:assets`. Passes today; noted so Iteration 2 verifies `npm run check:assets` after applying Finding 2.

---

## Verified Claims

- `npm run typecheck && npm run build:offline && npm run lint && npm run check:assets && npm run check:tokens && npm run test:fast` → verified by independent execution → **PASS** (66/66 fast tests; CSS `35 KB` vs reported `34.9 KB`, still within `35 KB` budget)
- Full unit suite excluding `secrets-history.test.js` → verified by independent execution → **PASS** (152/152)
- `test/secrets-history.test.js` unmodified and fails solely on shallow clone → verified via `git diff`, `git rev-parse --is-shallow-repository` (`true`), and direct test run → **PASS**
- `npm run test:visual` → verified by independent execution → **PASS** (41 passed, 11 skipped, 0 failed)
- Live non-fixture preview (`npm run build` + real `media.mattdoes.online` posters + real `_headers` CSP in desktop & phone Chromium) → verified by independent execution → **PASS** (18/18 live poster JPEGs HTTP 200, 0 axe violations, 0 console/page errors, 0px overflow)
- F1–F15 implementation quality & `AGENTS.md` compliance → verified via full 26-file `git diff` inspection → **PASS with 3 Major + 3 Minor findings above**

---

## Challenge Summary (Adversarial Stress-Test)

**Overall risk assessment**: **MEDIUM** (until Findings 1–3 are resolved, then LOW)

- **Browser shortcut collision (`birds1` `#field` & `/watching/` `#scene`)**: Confirmed failure mode via code trace (`birds1.js:1359`, `station.js:223`) — **FAIL** (Finding 1 & Finding 2).
- **Token inlining regex safety (`lib/design-tokens.js:160`)**: Verified `(^|[{;]|\*/)(\s*)${escaped}\s*:\s*(?:[^;"']|"[^"]*"|'[^']*')*;` only strips static non-live declarations and preserves polarity `--focus`/`--field`/`--ink`/`--rule` in built `dist/station.*.css` — **PASS**.
- **All 4 `forced-colors` toggle states (`static/ether.css:172-179`)**: Traced `(posters: on/off) × (axis: across/down)` truth table — exact 2 active segments highlighted in every state — **PASS**.
- **`.album-tile` `:focus-visible` vs `:hover` specificity (`concepts/hub.css:158,166,453`)**: Verified `(0,3,1)` `:focus-visible` rule wins over `(0,2,0)` `:hover` rule — **PASS**.
- **`birds1` 200% zoom & `667×375` landscape reflow (`concepts/birds1/birds1.css:299`)**: Verified `@media (max-height: 520px)` covers both `667×375` and 200% full-page zoom of `1280×800` (`640×400`), and `.stage { min-height: 0 }` prevents `.bar` clipping at 200% text-only zoom on `1280×800` — **PASS**.
- **Streamed HTML race & no-JS fallback (`static/poster-prefs.js:329-342`)**: Verified `MutationObserver` remains active until `readyState !== 'loading'` + `DOMContentLoaded` cleanup, and `html[data-js="off"]` hides dead controls and unpopulated `<img>` — **PASS** (minor desktop first-child alignment note in Finding 5).
- **`test/secrets-history.test.js` on full clone**: Unchallenged locally because workspace clone is shallow (`true`); must pass in CI (`fetch-depth: 0`).

---

## 2. Logic Chain
1. Independent execution of every build, lint, token, asset-budget, unit, Playwright visual/axe, and live non-fixture preview check confirmed Worker 1's implementation is genuine, passes all existing and new automated gates, and renders real `media.mattdoes.online` posters and Suno covers cleanly under real CSP.
2. Full `git diff` review across all 26 files confirmed F1–F14 are cleanly implemented and comply with `AGENTS.md` (Home ether aesthetic, comment rules, zero invented data, zero test weakening).
3. Adversarial inspection of the new `keydown` handlers in `concepts/birds1/birds1.js:1359` and `static/station.js:223` revealed missing modifier-key guards that intercept `Ctrl+0`/`Ctrl++`/`Ctrl+-` (browser zoom) and `Alt+ArrowLeft`/`Cmd+ArrowLeft` (browser Back).
4. Cross-checking `PROJECT.md` F15 against `test/contrast.test.js` and `lib/design-tokens.js` revealed that `concepts/*.css` token compliance is currently clean but not yet enforced by an automated test.
5. Because Findings 1–3 directly affect keyboard accessibility guarantees and F15 check coverage and are trivial to fix cleanly in Iteration 2, the verdict is `REQUEST_CHANGES`.

## 3. Caveats
- `test/secrets-history.test.js` could not pass locally due to the shallow sandbox git clone (`git rev-parse --is-shallow-repository` === `true`); verified the test file itself is untouched.
- During live preview verification from `http://127.0.0.1`, live `media.mattdoes.online` poster bytes were fetched directly via Node `fetch()` (confirming 18/18 HTTP 200 `image/jpeg`) and fulfilled to Chromium via `page.route` to avoid the sandbox Chromium cross-origin ORB proxy block while testing under the real `dist/_headers` CSP.

## 4. Conclusion
**Verdict: `REQUEST_CHANGES`**.  
Require Worker 1 to address the 3 Major findings (and optionally Minor Findings 4–5) in Iteration 2:
1. Add modifier-key guard (`ctrlKey || metaKey || altKey`) to `concepts/birds1/birds1.js:1359` (+ test coverage).
2. Add modifier-key guard (`altKey || ctrlKey || metaKey`) to `static/station.js:223` while keeping `npm run check:assets` within `asset-budget.json`.
3. Add automated `violationsInCss` check for `concepts/hub.css` and `concepts/birds1/birds1.css` in `test/contrast.test.js` (or `test/design-tokens.test.js`).
4. (Minor) Use `stop(true)` in `concepts/birds1/birds1.js:229,257` `resume().catch()` handlers.

## 5. Verification Method
After Iteration 2 fixes, re-run from `/home/antigravity/mattdoesgh/mattdoes-site`:
1. `npm run typecheck && npm run build:offline && npm run lint && npm run check:assets && npm run check:tokens && npm run test:fast` (must exit 0, `total JS <= 34 KB`, `total CSS <= 35 KB`).
2. `node --test $(ls test/*.test.js | grep -v secrets-history.test.js)` (must exit 0, verifying new `concepts/*.css` token compliance test).
3. `npm run test:visual` (must exit 0, verifying `birds1` and `#scene` modifier-key shortcuts are not intercepted).
4. Inspect `git diff -- concepts/birds1/birds1.js static/station.js test/` to confirm targeted fixes without regressions.
5. **Invalidation conditions**: Any further edit to `static/*.{js,css}`, `concepts/**`, `site/**`, or `lib/**` invalidates prior runs and requires re-running steps 1–3.
