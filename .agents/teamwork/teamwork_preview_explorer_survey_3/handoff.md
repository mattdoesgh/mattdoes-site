# Survey Explorer 3 Handoff — CSS, Visual Accessibility, Responsive Layout & Visual Test Guardrails

> **Core Summary**: While solid text tokens (`--ink`, `--pink`, `--mint`, `--bone`, `--violet`) clear WCAG AA/AAA on solid backgrounds, the site has **critical focus-visibility failures (1.00:1 invisible focus rings)** across every page caused by two systemic bugs: (1) `outline-color` is inverted to match the page background (`--field`) whenever an interactive control inverts its own fill on `:focus-visible`, and (2) `lib/publish-unshared.js` does not inline static tokens, so `--outline-focus: 3px solid var(--focus)` eagerly resolves to `#f7c8d8` on `:root` and produces invisible pink-on-pink focus rings on every control in `/unshared/birds1/` except `.home`. Additional AA/UX issues include `--dim` dropping to **4.37:1** over `--veil` on animated canvas glyphs, **1.65:1** control borders on `.poster-track`, **zero `@media (forced-colors: active)` support**, `.spell-out` clipping off narrow phones via `white-space: pre`, `birds1` `height: 100dvh; overflow: hidden` clipping controls on short/zoomed viewports, mono heading line-height collisions (`0.9`), and unguarded gaps in the visual/axe test suite.

---

## 1. Observation

### 1.1 CSS Architecture & Design System Inventory

All stylesheets and their build pipelines:

| Stylesheet | Pages | Built via | Tokens inlined? | Scanned by `check:tokens`? |
|---|---|---|---|---|
| `site/tokens.css` (193 lines) | Imported by all | Single source of truth for colors, fonts, sizes, spacing, borders, safe-area `env()` | Source | Source |
| `static/station.css` (1520 lines) | `/`, `/watching/`, `/404.html`, `/frequency/` | `lib/emit/assets.js` (`expandCssImports` + `inlineStaticTokens` + `lightningcss`) | **Yes** | **Yes** |
| `static/hero.css` (345 lines) | `/` (home ether) | `lib/emit/assets.js` (`inlineStaticTokens` + `lightningcss`) | **Yes** | **Yes** |
| `static/ether.css` (145 lines) | `/watching/` | `lib/emit/assets.js` (`inlineStaticTokens` + `lightningcss`) | **Yes** | **Yes** |
| `concepts/hub.css` (492 lines) | `/unshared/` | `lib/publish-unshared.js:21-30` (verbatim `@import` splice of `tokens.css`) | **No** | **No** (`lib/design-tokens.js:328` only walks `static/` and `site/`) |
| `concepts/birds1/birds1.css` (319 lines) | `/unshared/birds1/` | `lib/publish-unshared.js:21-30` (verbatim `@import` splice of `tokens.css`) | **No** | **No** |

**Design System Tokens (`site/tokens.css`)**:
- **Palette** (`site/tokens.css:8-19`): `--black: #000000`, `--white: #ffffff`, `--pink: #f7c8d8`, `--mint: #cdeee2`, `--violet: #a99bff`, `--bone: #f1eef8`, `--dim: #8a96a2`, `--veil: rgba(0, 0, 0, 0.8)`.
- **Three Polarities**:
  - Default `field` (`:root`, `site/tokens.css:21-26`): `--field: #000000`, `--ink: #ffffff`, `--focus: #f7c8d8`, `--rule: rgba(247, 200, 216, 0.28)`, `color-scheme: dark`. Used on `/`, `/404.html`, `/frequency/`.
  - `body[data-polarity="flip"]` (`site/tokens.css:176-182`): `--field: #f7c8d8`, `--ink: #000000`, `--focus: #000000`, `--rule: rgba(0, 0, 0, 0.18)`, `color-scheme: light`. Used on `/unshared/birds1/`.
  - `body[data-polarity="ether"]` (`site/tokens.css:186-192`): `--field: #000000`, `--ink: #f1eef8`, `--focus: #a99bff`, `--rule: rgba(205, 238, 226, 0.22)`, `color-scheme: dark`. Used on `/watching/` and `/unshared/`.
- **Fonts** (`site/tokens.css:28-30`): `--display` (`"Anton"`, bundled Latin WOFF2 in `static/fonts/Anton-latin.woff2` with `font-display: swap`), `--body` (`system-ui, sans-serif`), `--mono` (`ui-monospace, "Cascadia Mono", "Segoe UI Mono", Menlo, Consolas, monospace`). Commit `1c2549c` switched all pages except `birds1` and the home hero canvas mask to `--mono`.
- **Breakpoints**: Single desktop breakpoint `@media (min-width: 1024px)` across `station.css:1079`, `hero.css:324`, `ether.css:139`, `hub.css:316,474,487`, `birds1.css:284`; plus phone/narrow media queries `@media (hover: none) and (max-width: 1023px)` (`station.css:322`, `hub.css:301`) and `@media (hover: hover) and (max-width: 1023px)` (`station.css:396`).
- **Asset Budgets** (`asset-budget.json:1-11`): `station <= 29.5 KB`, `hero <= 19 KB`, `ether <= 6 KB`, `totalJsKb <= 34 KB`, `totalCssKb <= 35 KB`.

---

### 1.2 Exact WCAG 2.1 Color Contrast Audit

Computed via exact W3C WCAG 2.1 relative luminance formula (`sRGB <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`) with alpha-over-background compositing where applicable:

| Foreground / Element | Background | Effective Hexes (fg / bg) | Exact Ratio | WCAG AA | WCAG AAA | Location |
|---|---|---|---|---|---|---|
| `--white` (`--ink`, field) | `--black` (`--field`) | `#ffffff` / `#000000` | **21.00:1** | PASS (4.5) | PASS (7.0) | `site/tokens.css:8-9,21-22` |
| `--bone` (`--ink`, ether) | `--black` | `#f1eef8` / `#000000` | **18.33:1** | PASS | PASS | `site/tokens.css:17,187-188` |
| `--mint` / `--black` | `--black` / `--mint` | `#cdeee2` / `#000000` | **16.92:1** | PASS | PASS | `site/tokens.css:15`, `ether.css:34,70-71,121-122`, `hub.css:450-451,470-471` |
| `--pink` / `--black` | `--black` / `--pink` | `#f7c8d8` / `#000000` | **14.21:1** | PASS | PASS | `site/tokens.css:10,23,177-179`, `station.css:60-61,69-70,97,112,141` |
| `--violet` (`--focus`, ether, stars) | `--black` | `#a99bff` / `#000000` | **8.82:1** | PASS | PASS | `site/tokens.css:16,189`, `ether.css:100`, `hero.css:287`, `hub.css:429` |
| `--dim` (ether labels, flags, log) | `--black` | `#8a96a2` / `#000000` | **6.96:1** | PASS | FAIL (7.0) | `site/tokens.css:18`, `ether.css:40,53,104`, `hero.css:107` |
| `--bone` on `--veil` over bone glyph | `rgba(0,0,0,0.8)` over `#f1eef8` | `#f1eef8` / `#303032` | **11.49:1** | PASS | PASS | `static/hero.css:122-123` |
| `--pink` on `--veil` over bone glyph | `rgba(0,0,0,0.8)` over `#f1eef8` | `#f7c8d8` / `#303032` | **8.91:1** | PASS | PASS | `static/hero.css:122,183,249` |
| `--violet` on `--veil` over bone glyph | `rgba(0,0,0,0.8)` over `#f1eef8` | `#a99bff` / `#303032` | **5.53:1** | PASS | FAIL | `static/hero.css:122,287` |
| `--dim` on `--veil` over pink glyph | `rgba(0,0,0,0.8)` over `#f7c8d8` | `#8a96a2` / `#31282b` | **4.74:1** | PASS | FAIL | `static/hero.css:122,217,282` |
| **`--dim` on `--veil` over mint glyph** | `rgba(0,0,0,0.8)` over `#cdeee2` | `#8a96a2` / `#29302d` | **4.48:1** | **FAIL (4.5)** | FAIL | `static/hero.css:122,217,282` |
| **`--dim` on `--veil` over bone glyph** | `rgba(0,0,0,0.8)` over `#f1eef8` | `#8a96a2` / `#303032` | **4.37:1** | **FAIL (4.5)** | FAIL | `static/hero.css:122,217,282` |
| **`--rule` (ether) on `.poster-track` / `.poster-seg` border** | `--black` | `#2d3432` / `#000000` | **1.65:1** | **FAIL UI (3.0)** | FAIL | `site/tokens.css:190`, `static/ether.css:60-63` |
| `--rule` (field) decorative hairline | `--black` | `#45383c` / `#000000` | **1.88:1** | Exempt if decorative | — | `site/tokens.css:24`, `station.css:137,989` |
| `--rule` (flip) decorative hairline | `--pink` | `#cba4b1` / `#f7c8d8` | **1.50:1** | Exempt if decorative | — | `site/tokens.css:180` |
| `.axis-across` disabled (`opacity: 0.35`) | `--black` (ether) | `#545357` / `#000000` | **2.75:1** | Exempt (inactive) | — | `static/station.css:640-644` |
| `.pull-hint` step 1 (`opacity: 0.35`) | `--black` | `#545357` / `#000000` | **2.75:1** | Transitional | — | `static/station.css:1452` (reaches 18.33:1 at step 7) |
| **`.spell-sign` focus delta (`--bone` → `--pink`)** | Color-only change | `#f7c8d8` vs `#f1eef8` | **1.29:1** | **FAIL (1.4.1 / 2.4.7 / 3.0)** | FAIL | `static/hero.css:257-268` |
| **`.preview a` vs surrounding `//` text** | Color-only (no underline) | `#8a96a2` vs `#8a96a2` | **1.00:1** | **FAIL (1.4.1)** | FAIL | `static/station.css:154-165`, `static/hero.css:212-231` |
| **Inverted focus outlines on dark/ether pages** | `--black` (`--field`) | `#000000` / `#000000` | **1.00:1** | **FAIL (2.4.7 / 1.4.11)** | FAIL | `station.css:78,412,871,1025,1127`, `hub.css:79,452` |
| **Inverted focus outlines on flip pages (`birds1`)** | `--pink` (`--field`) | `#f7c8d8` / `#f7c8d8` | **1.00:1** | **FAIL (2.4.7 / 1.4.11)** | FAIL | `birds1.css:49,223`, `station.css:419,1036`, `hub.css:298` |

---

### 1.3 Focus Indicator Audit (`:focus` & `:focus-visible`)

1. **Global pattern**: `station.css:50-57`, `hub.css:46-53`, `birds1.css:44-51` all set:
   ```css
   :focus { outline: var(--outline-none); }
   :focus-visible { outline: var(--outline-focus); outline-offset: var(--outline-offset); }
   ```
   (`--outline-focus: 3px solid var(--focus); --outline-offset: 3px;`, `site/tokens.css:107,109`).
2. **CRITICAL — Inverted `outline-color` matches page background (1.00:1 invisible rings)** because CSS `outline` with `outline-offset: 3px` renders **outside** the element onto `--field`:
   - `static/station.css:76-80` & `concepts/hub.css:77-81`: `.skip-link:focus` sets `outline: var(--outline-black)` (`#000000`) on black pages (`/`, `/watching/`, `/unshared/`, `/404.html`, `/frequency/`) → **1.00:1**.
   - `static/station.css:1021-1026`: `.socials a:focus-visible` sets `background: var(--pink); color: var(--black); outline-color: var(--black);` on black `--field` → **1.00:1**.
   - `static/station.css:1032-1037`: `body[data-polarity="flip"] .socials a:focus-visible` sets `outline-color: var(--pink)` on pink `--field` → **1.00:1**.
   - `static/station.css:867-872` (inherited by `static/ether.css:119-123`): `.scene-close:focus-visible` sets `outline-color: var(--black)` inside `<dialog class="scene">` (`background: #000000`) → **1.00:1**.
   - `static/station.css:408-420` & `1123-1128`: `.verb:focus-visible` sets `outline-color: var(--black)` on black `--field` (overridden on `/` by `hero.css:196` `outline-color: var(--pink)`, which is 14.21:1) and `body[data-polarity="flip"] .verb:focus-visible` sets `outline-color: var(--pink)` on pink `--field` → **1.00:1**.
   - `concepts/hub.css:447-453`: `body[data-polarity="ether"] .verb:focus-visible` (`birds1` link on `/unshared/`) sets `background: var(--mint); color: var(--black); outline-color: var(--black);` on black `--field` → **1.00:1**.
   - `concepts/hub.css:294-299`: base `.verb:focus-visible` sets `outline-color: var(--pink)` (invisible on flip pink).
   - `concepts/birds1/birds1.css:222-224`: `.play[aria-pressed="true"]:focus-visible` sets `outline-color: var(--pink)` on pink `--field` → **1.00:1**.
3. **CRITICAL — Eager `:root` evaluation of `--outline-focus` breaks `/unshared/birds1/` (and miscolors `/unshared/`)**:
   - `site/tokens.css:23,107` defines `--focus: var(--pink)` and `--outline-focus: 3px solid var(--focus)` on `:root`.
   - `lib/publish-unshared.js:27-29` embeds `site/tokens.css` verbatim into `dist/unshared/hub.css` and `dist/unshared/birds1/birds1.css` WITHOUT calling `inlineStaticTokens()`.
   - In CSS, `var(--focus)` inside `--outline-focus` resolves at computed-value time on `:root` (`3px solid #f7c8d8`), so `body[data-polarity="flip"] { --focus: var(--black); }` does **not** update `--outline-focus`.
   - The author noticed this only on `a.home` (`concepts/birds1/birds1.css:129-133`: `/* The shared focus token resolves on the root, so it stays pink on this pink page. The link uses black so the ring stays visible. */`) and missed **all 4 other interactive controls on `/unshared/birds1/`**: `.sign a`, `canvas#field[tabindex="0"]`, `button.play` (when `aria-pressed="false"`), and `input#volume[type="range"]` — all get **1.00:1 pink-on-pink invisible outlines**!
   - On `/unshared/` (`hub.css`), `:focus-visible` on `.sign a`, `.album-tile`, and `.tracks a` resolves to `#f7c8d8` (pink) instead of `--violet` (`#a99bff`), though pink on black is still 14.21:1.
4. **CRITICAL — `.hero .spell input` suppresses focus indicator (`static/hero.css:257-268`)**:
   - `outline: var(--outline-none)` suppresses focus ring on both `:focus` and `:focus-visible`.
   - The sole non-caret cue is `.hero .spell:focus-within .spell-sign { color: var(--pink); }` (changing 1 glyph `>` from `#f1eef8` to `#f7c8d8`, a **1.29:1** delta), while `.hero .spell input:focus::placeholder { color: transparent; }` removes the blinking `_`.
   - Note test guardrail: `test/home-ether.test.js:65` asserts `assert.doesNotMatch(css, /\.spell:focus-within\s*\{[^}]*outline:\s*var\(--outline-focus\)/);` (from commit `99c6087` to avoid a box outline on phone taps).
5. **Focus ring geometry distortion on `.poster-switch` (`static/station.css:580-590`)**:
   - `padding-top: var(--hit-pad); margin-top: calc(var(--hit-pad) * -1);` on `:first-child` and `padding-bottom` / `margin-bottom` on `:last-child` causes `:focus-visible` outline on `posters` / `layout` switches to draw an asymmetric 44px tall ring extending ~33px into empty space above or below the 11px visual row.

---

### 1.4 Reduced Motion, Forced Colors, Contrast & Pointer/Hover Media Queries

1. **`@media (forced-colors: active)`**: **0 occurrences** across the entire repository.
   - Active `.poster-seg` (`static/station.css:620-637`, `static/ether.css:65-79`) conveys state **only** via `background` fill (`var(--mint)` / `var(--ink)`), which Forced Colors mode strips → impossible to tell `on` vs `off` or `across` vs `down`.
   - `concepts/birds1/birds1.css:254-282`: custom `input[type="range"]` track and thumb rely solely on `background: var(--black); border: none;` → become **invisible** in Forced Colors mode.
   - `static/hero.css:93-95`: `.hero[data-drawn] .hero-word { color: transparent; }` is overridden to `CanvasText` in Forced Colors mode, colliding giant Anton `"matt does"` directly over the `<canvas>` ASCII art.
   - `.skip-link` (`station.css:64-74`, `hub.css:65-75`, `birds1.css:78-88`) and `.play` (`birds1.css:180-193`) have `border: none` and rely on `background` fills.
2. **`@media (prefers-contrast: more)`**:
   - Exists only in `static/station.css:1056-1073`; **missing** from `hero.css`, `ether.css`, `hub.css`, and `birds1.css`.
   - Bug in `station.css:1057-1060`: `.verb, .site-footer { border-top-width: var(--line-thick); }` — `.verb` has **no `border-top-style`** (border is on `.verb-row`), so `.verb` is a no-op; on desktop (`>=1024px`), `station.css:1283` sets `.site-footer { border-top: 0; }` later in the cascade, overriding it.
   - Does not boost `--dim` to `--ink`, `--rule` to `currentColor`, or `--veil` to `var(--black)`.
   - `static/station.css:158-165` intentionally overrides `a { text-decoration: underline }` on `.preview a` even when `prefers-contrast: more` is active.
3. **`@media (prefers-reduced-motion)`**:
   - Generally well-implemented in `station.css:215,1039-1054,1475,1515`, `hero.css:294`, `hero.js:36,640,652,737,897`, `hub.css:256-262`, `birds1.js:28-29,1143,1345-1366`.
   - **Gaps found**:
     - `concepts/hub.css:458-467` defines `.ether-veil` and `.ether-rise` (`transition: opacity 0.9s ...`) with **no `@media (prefers-reduced-motion: reduce)` override** (unlike `station.css:1044-1049` which has `*, *::before, *::after { transition: none !important; }`).
     - `static/ether.js:21-39,349`: If `prefers-reduced-motion: reduce` is toggled on dynamically, `ether.js:349` calls `still(); run();` but never removes `.ether-veil` from below-the-fold items. Also, `.ether-veil` (`opacity: 0`) hides off-viewport items inside `rootMargin: '0px 0px -4% 0px'`, so a keyboard-focused or Find-in-Page element sitting in the bottom 4% band stays invisible unless `.ether-veil:focus-within` overrides opacity/filter/transform.
     - `static/poster-prefs.js:77,174-205` + `station.css:1515-1519`: under reduced motion, `.pull-hint` is hidden (`display: none`), yet bottom overscroll still triggers `commitDown()` (explicitly tested in `test/poster-controls.test.js:444-453`).
4. **Global key capture & link delay UX/A11y notes**:
   - `static/hero.js:804-809`: global `keydown` redirects any single letter key (even when focus is on an `<a>` link!) into `.spell input` (WCAG 2.1 SC 2.1.4 Character Key Shortcuts concern).
   - `static/hero.js:732-741`: clicking a verb link under `no-preference` motion runs a 1900ms summoning animation before navigating, with no live status announcement and swallowing a second click/Enter instead of letting users skip straight to the page.
5. **`@media (hover: hover)` / `(pointer: coarse)` & touch**:
   - `concepts/hub.css:382-398` omits `-webkit-user-select: none; user-select: none; -webkit-touch-callout: none;` on `.ether-band` (present on `static/ether.css:20-22` from commit `770f0cb`).
   - `static/station.css:727-732` hides horizontal scrollbar (`scrollbar-width: none`) on `.feed` even on narrow hover/fine-pointer desktop windows (`768px–1023px`) where `.feed` is a horizontal flex strip with no arrow controls or drag-to-scroll.
   - `static/station.css:571,646-650`: `[data-axis-toggle][aria-disabled="true"]` keeps `cursor: pointer` and underlines `.poster-key` on `:hover` despite being disabled when `data-posters="off"`.

---

### 1.5 Typography, Touch Targets & Responsive Reflow Audit

1. **Horizontal clipping & overflow hazards**:
   - **`static/hero.css:279-284` (`.hero .spell-out { white-space: pre; }`)**: `answer(r)` in `hero.js:771-780` outputs strings up to ~37 chars (`✗ unanswered  {11/5}  <- heading home`, ~355px at 16px mono). On 320px–390px phones or at 200% text zoom, `white-space: pre` overflows the 288px–358px container and is silently clipped by `.hero-pin { overflow: clip; }` (`hero.css:27`).
   - **`static/hero.css:167` (`.hero .verb { white-space: nowrap; }`)**: `> invoke letterboxd` (~182px at 16px) grows to ~365px at 200% text zoom (`html { font-size: 32px }`), exceeding a 320px viewport (`288px` inner width) and silently clipping inside `.hero-pin { overflow: clip; }` (unseen by `scale.spec.js` because `overflow: clip` keeps `scrollWidth === clientWidth`!).
   - **`concepts/birds1/birds1.css:29-31` (`body { height: 100vh; height: 100dvh; overflow: hidden; }`)**: On short landscape phones (e.g., 667×375, 844×390) or 200% text zoom, `overflow: hidden` clips `.bar` (play + volume slider) or crushes `.stage` (`min-height: 0`) to unreadable height.
   - **`static/station.css:843-865` (`.scene-close`) & `1256-1271` (`.scene.is-review .scene-copy`)**:
     - On mobile, `.scene-close` is `position: fixed; background: transparent;` — scrolled review text in `.scene-panel` passes directly behind the transparent `close` text, colliding visually.
     - On desktop (`>=1024px`), `.scene.is-review .scene-copy` uses `justify-content: center; max-height: 100%;` without `overflow-y: auto` or `safe center` — long reviews or 200% text zoom can clip the top of `#scene-title`.
2. **Typography & Readability**:
   - **`--type-setting` (`site/tokens.css:46`)**: `clamp(0.5625rem, 0.05rem + 1.95vw, 1.2rem)` computes to **`9px`** on 320px–390px phones (`posters on off`, `layout across down`) — very small for low-vision users. (Constrained by `test/poster-controls.test.js:76`, `test/visual/pages.spec.js:361,385`, and `test/visual/scale.spec.js:95-98`.)
   - **Mono line-height collisions (`0.9`)**: After commit `1c2549c` switched headings from Anton to `--mono`, `.sign` (`station.css:89`, `hub.css:105`), `.contact h2`/`.players h2` (`station.css:437`), `.contact a`/`.prize-line a` (`station.css:89`), and `.home-suno-sign` (`station.css:305`) retained `line-height: 0.9` (only `.film .name, .scene-title` in `ether.css:95` was bumped to `1.2`). When `matt does letterboxd` or `unshared does suno` wraps onto two lines on 320px–480px phones, mono descenders and ascenders collide.
   - **Link discoverability**: `.sign a` (`station.css:100-103`, `hub.css:110-112`) is the sole "back to home" link on `/watching/`, `/unshared/`, and `/404.html`, yet has `text-decoration: none` with zero `:hover` state. `.preview a` on `/` has identical color (`--dim`) to surrounding `// ` and `text-decoration: none` on all states (`station.css:159-165`).
3. **Touch Target Sizes (WCAG 2.5.8 — 24×24 CSS px minimum, 44×44 recommended)**:
   - **FAIL**: `.scene-source a` (`station.css:949-965`): standalone `letterboxd` link inside modal `<dialog id="scene">` is `0.95rem` (15.2px) × `1.5` = **22.8px tall** on phones (no padding, no `min-height`) — **fails WCAG 2.5.8 (24px)**.
   - **Borderline**: `.hero .preview a` (`hero.css:212-222`): `1rem` × `1.4` = **22.4px tall** on phones (no padding allowed in `station.css` per `home-preview.test.js:78`).
   - **Borderline**: `html[data-posters="off"] .film .film-open` (`station.css:1379-1404`): `1.15rem` (18.4px) × `1.2` = **22.1px tall** for single-line titles on 320px (clears 2.5.8 only via 12px row gap spacing exception, below 44px touch target).
   - **Borderline**: Single-line `h1.sign a` on `/404.html` and `/unshared/birds1/` at 320px: `1.75rem` (28px) × `0.9` = **25.2px tall** (clears 24px AA, below 44px touch).
   - **Passing (44px–56px)**: `.hero .verb`, `.hero .home-suno-sign a`, `.hero .spell`, `.socials a`, `.poster-switch`, `.scene-close`, `.album-tile` (57.6px–71.6px), `.tracks a`, `hub` `a.verb`, `birds1` `a.home`, `button.play`, `input#volume`.

---

### 1.6 Visual Test Suite, Design Guardrails & Git Philosophy Audit

- **Recent git history (last 20 commits)** shows a disciplined minimalist design philosophy:
  - `1c2549c`: Unifies site in `--mono` and matches pink footer marks across ether pages.
  - `770f0cb`: Eliminates phone touch-drag flicker on ether canvas and disables text selection/callout on ASCII art (keeping `.hero input` selectable).
  - `45a3cf7`: Draws Letterboxd ratings as pink/violet ASCII `*` with clip-path crushed half-star (explicitly avoids `linear-gradient` because `test/contrast.test.js:59-63` bans gradients).
  - `936461f`: Star domain animation on home/ether; respects `prefers-reduced-motion` with static frame.
  - `bbe2e9c`: **Removed all 13 PNG screenshot baselines and `toHaveScreenshot`**; browser CI now runs Playwright DOM/computed-style/layout/axe specs (`test/visual/axe.spec.js`, `pages.spec.js`, `scale.spec.js`).
  - `eefe79c`: Replaced prose agent docs with automated checks in `test/repo-rules.test.js` (`AGENTS.md` + `README.md` only).
  - `99c6087`: Removed focus box on `.spell` input for terminal-prompt feel on phones, raised `--type-prompt` floor to `1rem` to prevent iOS auto-zoom.
  - `8c0951e`: Fit home hero + footer in `100svh` with `--hero-min: 20rem`.
- **Hard Guardrails enforced by tests & `AGENTS.md`**:
  1. `AGENTS.md`: *"Home is the ether: glyphs on black. No explanation, flavor text, numbering, or unfold or wipe animation on the page. Hover hit areas stay stable and the phone layout stays clean."*
  2. `AGENTS.md`: *"A comment may name a browser quirk, a CSP constraint, a spec rule, or a security invariant. Never a conversation, a person, or a past version."*
  3. `AGENTS.md`: *"A new rule belongs in a check, not in a new doc."* (Enforced by `test/repo-rules.test.js:33-38` — no new `.md` files).
  4. `scripts/check-design-tokens.js` (`lib/design-tokens.js`): Zero raw colors/hexes/named colors/font-families/font-sizes/border-radius outside `site/tokens.css` (in `static/` and `site/`). Note: CSS System Color keywords (`Canvas`, `CanvasText`, `Highlight`, `HighlightText`, `ButtonText`, `LinkText`) are NOT in `NAMED_COLORS` (`lib/design-tokens.js:52-55`) and pass `check:tokens` cleanly!
  5. `test/design-tokens.test.js:62-84`: No `env()` outside `site/tokens.css`.
  6. `test/contrast.test.js:59-63`: No `linear-gradient`, `repeating-linear-gradient`, or `background-image` in `station.css` or `tokens.css`.
  7. `test/repo-rules.test.js:40-46`: No positioned `::before`/`::after` pseudo-elements with negative offsets (without `pointer-events: none`) to grow hit areas.
  8. `test/asset-contract` / `scripts/check-asset-budget.js`: Must stay within `asset-budget.json` limits.
  9. **Existing tests that pin specific CSS rules (coordinate before editing)**:
     - `test/home-ether.test.js:65`: `assert.doesNotMatch(css, /\.spell:focus-within\s*\{[^}]*outline:\s*var\(--outline-focus\)/)`
     - `test/home-preview.test.js:76,78`: asserts `.preview a, .preview a:hover, .preview a:focus, .preview a:focus-visible, .preview a:active { text-decoration: none; }` and no `padding` on `.preview a` in `station.css`.
     - `test/visual/pages.spec.js:177-178`: asserts home `.preview` and `.preview a` color is `rgb(138, 150, 162)` (`#8a96a2`).
     - `test/poster-controls.test.js:76,237`: pins exact `--type-setting` clamp and `html[data-posters="off"] .axis-across { ... opacity: 0.35 }`.
     - `test/visual/pages.spec.js:361,385,425` & `test/visual/scale.spec.js:95-98`: pins `controlsH / numH` between `0.4` and `0.62`, `trackH < 22`, and `.axis-across` opacity `< 0.5`.
- **Why current visual/axe tests missed these bugs**:
  - `test/visual/axe.spec.js:28-30` ignores `moderate`/`minor` violations, never opens `#scene` dialog, never submits a spell, never tests `axis=down` or `forced-colors: active`.
  - `test/visual/pages.spec.js:157-161` checks focus ring color ONLY on `birds1` `a.home` (the sole element with a workaround) and `pages.spec.js:511-516` checks `outlineStyle`/`outlineWidth` but NOT `outlineColor` contrast against page background.
  - `test/contrast.test.js` only checks solid token pairs on `#000000`/`#f7c8d8`, never composited `--veil`, control `--rule` borders, or `:focus-visible` outline contrast.
  - `test/visual/scale.spec.js` tests `height: 800` only (no landscape phone height) and relies on `scrollWidth - clientWidth` (which cannot detect clipping inside `overflow: clip` / `overflow: hidden`).

---

## 2. Logic Chain

1. **Root Cause of Invisible Focus Rings on Inverted Controls (Observation 1.3.2)**:
   - Because `outline` with `outline-offset: 3px` paints in the margin **outside** an element's border box, its adjacent background is the parent `--field` (black `#000000` on field/ether pages; pink `#f7c8d8` on flip pages), NOT the element's own inverted `:focus-visible` fill.
   - Setting `outline-color: var(--black)` when inverting to a pink/mint fill on a black page (or `outline-color: var(--pink)` on a pink page) produces a 1.00:1 invisible ring.
   - **Therefore**, keeping `outline-color: var(--focus)` (or removing the broken `outline-color` overrides on `.socials a`, `.scene-close`, `.verb`, `.play[aria-pressed="true"]`, and updating `.skip-link:focus` to `outline: var(--outline-focus)`) immediately restores **14.21:1** (pink on black / black on pink) and **8.82:1** (violet on black) focus rings with a clean 3px gap separating the inverted box from the ring!
2. **Root Cause of Invisible Focus Rings on `/unshared/birds1/` (Observation 1.1 & 1.3.3)**:
   - `site/tokens.css:107` declares `--outline-focus: 3px solid var(--focus)` on `:root`.
   - `lib/emit/assets.js` runs `inlineStaticTokens()`, which turns `outline: var(--outline-focus)` into `outline: 3px solid var(--focus)` in `station.css`, so `var(--focus)` evaluates dynamically per `body[data-polarity]`.
   - `lib/publish-unshared.js` does NOT run `inlineStaticTokens()`, leaving `--outline-focus` on `:root` where CSS eagerly substitutes `:root`'s `--focus` (`#f7c8d8`).
   - **Therefore**, either (a) defining `outline: var(--line-thick) solid var(--focus);` in `:focus-visible` (or overriding `--outline-focus: 3px solid var(--focus);` inside `body[data-polarity="flip"]` and `body[data-polarity="ether"]` in `site/tokens.css`), or (b) running `inlineStaticTokens` in `lib/publish-unshared.js`, fixes all 4 invisible focus rings on `/unshared/birds1/` AND fixes the ether violet focus ring on `/unshared/`. (Doing **both** `body[data-polarity]` re-declaration or `var(--line-thick) solid var(--focus)` ensures unbuilt local preview AND built output behave identically!)
3. **Root Cause of `--dim` AA Failure on Home Prompt (Observation 1.2)**:
   - `.hero-prompt` uses `background: rgba(0, 0, 0, 0.8)` over an animated canvas emitting `#f1eef8` and `#cdeee2` glyphs, raising the composited background to `#303032` and dropping `#8a96a2` (`--dim`) to **4.37:1** (< 4.5:1 AA).
   - Deepening `--veil` from `rgba(0, 0, 0, 0.8)` to `rgba(0, 0, 0, 0.88)` raises worst-case `--dim` contrast to **5.59:1** (AA ✓) while keeping `--dim` at `#8a96a2` (zero breakage to `pages.spec.js:177-178`) and preserving the translucent ether feel.
4. **Root Cause of Control Border & Forced-Colors Failures (Observation 1.2 & 1.4.1)**:
   - Reusing decorative `--rule` (`rgba(205, 238, 226, 0.22)` = **1.65:1**) on interactive `.poster-track` / `.poster-seg` fails WCAG 1.4.11 (3:1 UI component contrast), and relying solely on `background` fills for active toggle segments and `birds1` range track/thumb makes state/controls vanish under `forced-colors: active`.
   - Adding a dedicated control-border token (`--rule-control: rgba(205, 238, 226, 0.45)` → **3.75:1** on black) plus targeted `@media (forced-colors: active)` system-color rules solves both without changing the resting visual aesthetic.
5. **Root Cause of Silent Text Clipping on Narrow/Short/Zoomed Viewports (Observation 1.5.1)**:
   - `white-space: pre` on `.spell-out` inside `overflow: clip`, `white-space: nowrap` on `.hero .verb`, `height: 100dvh; overflow: hidden` on `birds1` `body`, and `justify-content: center` without `safe`/scroll on desktop `.scene-copy` all clip content without triggering `documentElement.scrollWidth > clientWidth`.

---

## 3. Caveats

1. **No `node_modules` installed in this workspace**: `npm run check` and `npm run test:visual` could not be executed during this read-only survey. All WCAG contrast ratios were verified mathematically with a Node.js script implementing the exact W3C WCAG 2.1 luminance formula (matching `culori`'s `wcagContrast`), and all CSS/DOM/test claims were verified directly via `view_file` and `grep`.
2. **Existing test pins vs. ideal UX**: Several areas have intentional aesthetic decisions pinned by unit/Playwright tests:
   - `test/home-ether.test.js:65` explicitly bans `outline: var(--outline-focus)` on `.spell:focus-within` (terminal aesthetic on phone tap). Our proposed fix uses a bottom underline/rule or inverted prompt chevron on `:has(input:focus-visible)` — zero box on phone tap, clear >=3:1 focus indicator on keyboard focus.
   - `test/home-preview.test.js:76,78` pins `text-decoration: none` and no `padding` on `.preview a` in `station.css`. Any underline/hover affordance on `.preview a` must either update that test deliberately or use a high-contrast color shift (`--dim` → `--bone`/`--pink`) on `:hover`/`:focus-visible` in `hero.css` (plus `line-height: 1.5` for >=24px target height).
   - `test/poster-controls.test.js:76,237` and `test/visual/scale.spec.js:95-98` pin `--type-setting` (9px floor) and `.axis-across` `opacity: 0.35`. Raising `--type-setting` above 9px requires coordinated updates to `poster-controls.test.js` and verification that `controlsH / numH <= 0.62` at 320px–390px.
3. **Asset byte budget**: `asset-budget.json` caps `station` at 29.5 KB and `totalCssKb` at 35 KB (minified). All proposed CSS additions are concise (~0.8–1.5 KB minified) and must be verified with `npm run check:assets` after build.
4. **Scope boundary**: Semantic HTML/ARIA attributes, screen-reader announcements, and JS keyboard mechanics are covered in depth by peer survey explorers; this report notes JS/HTML intersections only where they directly impact visual accessibility, focus visibility, motion, or reflow.

---

## 4. Conclusion — Prioritized Actionable Fix Strategy

All proposed changes preserve `AGENTS.md` invariants ("Home is the ether: glyphs on black...", stable hover hit areas, clean phone layout, tokens strictly in `site/tokens.css`, no gradients, no pseudo-element hit-area hacks).

### P0 — Critical WCAG A/AA Fixes (Invisible Focus Rings & Contrast Failures)

1. **Fix `:root` `--outline-focus` inheritance bug (`site/tokens.css:107,176-192` & `concepts/birds1/birds1.css:48-51,129-133`)**:
   - In `site/tokens.css:181` (`body[data-polarity="flip"]`) and `site/tokens.css:191` (`body[data-polarity="ether"]`), re-declare `--outline-focus: 3px solid var(--focus);` (or replace `outline: var(--outline-focus)` with `outline: var(--line-thick) solid var(--focus)` in `station.css:55`, `hub.css:51`, `birds1.css:49`, and `station.css:168`).
   - **Impact**: Fixes 1.00:1 invisible pink-on-pink focus rings on `.sign a`, `canvas#field`, `button.play`, and `input#volume` on `/unshared/birds1/` (restoring **14.21:1** black on pink) AND fixes `/unshared/` focus rings to ether violet (**8.82:1**). Removes the fragile single-element workaround comment at `birds1.css:129-133` (keep `a.home` verified by `pages.spec.js:161`).
2. **Remove broken background-matching `outline-color` overrides (1.00:1 → 8.82:1 / 14.21:1)**:
   - `static/station.css:76-80` & `concepts/hub.css:77-81`: Change `.skip-link:focus` from `outline: var(--outline-black)` to `outline: var(--outline-focus)` (keep `--outline-black` only on `body[data-polarity="flip"]`, which `--focus` already resolves to!). Result: 14.21:1 on field/flip, 8.82:1 on ether.
   - `static/station.css:1025`: Remove `outline-color: var(--black);` on `.socials a:focus-visible` (inherits `var(--focus)` → pink 14.21:1 on field, violet 8.82:1 on ether; or explicitly `outline-color: var(--pink)` for 14.21:1 on both).
   - `static/station.css:1036`: Remove `outline-color: var(--pink);` on `body[data-polarity="flip"] .socials a:focus-visible` (inherits `var(--black)` → 14.21:1 on pink).
   - `static/station.css:871`: Remove `outline-color: var(--black);` on `.scene-close:focus-visible` (inherits `var(--focus)` → pink 14.21:1 inside `.scene` black dialog; on ether `ether.css:120` optionally `outline-color: var(--violet)` 8.82:1 or `var(--mint)` 16.92:1).
   - `static/station.css:412,419,1127`: Remove `outline-color: var(--black)` / `var(--pink)` on `.verb:focus-visible` (inherits `var(--focus)`).
   - `concepts/hub.css:298,452`: Remove `outline-color: var(--pink)` and `outline-color: var(--black)` on `.verb:focus-visible` (inherits `var(--focus)` → violet 8.82:1 on ether black, black 14.21:1 on flip pink).
   - `concepts/birds1/birds1.css:222-224`: Remove `.play[aria-pressed="true"]:focus-visible { outline-color: var(--pink); }` (inherits `var(--black)` → 14.21:1 on pink).
3. **Add keyboard-visible terminal focus indicator on `.hero .spell` (`static/hero.css:257-268`)**:
   - Keep `outline: none` on `.hero .spell input` (preserving `test/home-ether.test.js:65` and zero box on phone tap).
   - Add an unmistakable terminal-style focus cue on keyboard focus (`:focus-visible`) with >=14:1 contrast against black:
     ```css
     .hero .spell:has(input:focus-visible) {
       border-bottom: var(--line-strong);
       border-bottom-color: var(--pink);
     }
     .hero .spell:focus-within .spell-sign {
       background: var(--pink);
       color: var(--black);
     }
     ```
     (Check `padding-bottom` / `box-sizing` so hover/focus height stays stable; inverting `>` to black-on-pink **14.21:1** + a 2px pink bottom rule on `:focus-visible` looks natively like a terminal cursor block while passing WCAG 2.4.7 & 2.4.13 and `home-ether.test.js:65`!)
4. **Fix `--dim` contrast over `--veil` on `/` (`site/tokens.css:19`)**:
   - Change `--veil: rgba(0, 0, 0, 0.8);` → `--veil: rgba(0, 0, 0, 0.88);`.
   - **Impact**: Worst-case `--dim` (`#8a96a2`) over bright bone canvas glyph rises from **4.37:1 (FAIL)** to **5.59:1 (AA PASS)**; `--violet` rises from 5.53:1 to **7.07:1 (AAA PASS)**; `--pink` rises to **11.40:1**; `--dim` hex stays `#8a96a2` (zero test breakage).
5. **Fix `.poster-track` / `.poster-seg` control border contrast (`site/tokens.css`, `static/ether.css:60-63`)**:
   - Add token `--rule-control: rgba(205, 238, 226, 0.45);` (effective `#5c6b66` on `#000000` = **3.75:1**, passing WCAG 1.4.11 >= 3:1; or `--dim` = **6.96:1**) and apply `border-color: var(--rule-control);` in `static/ether.css:60-63`. Keep decorative `--rule` unchanged on hairlines.

### P1 — High-Impact Accessibility & Forced-Colors / Reflow Fixes

6. **Add `@media (forced-colors: active)` support (`static/station.css`, `static/hero.css`, `static/ether.css`, `concepts/hub.css`, `concepts/birds1/birds1.css`)**:
   - **Active `.poster-seg`** (`station.css` / `ether.css`): set `forced-color-adjust: none; background: Highlight; color: HighlightText;` (or `border-bottom: 3px solid Highlight; font-weight: 700;`) on active segment selectors so `on`/`off` and `across`/`down` remain unmistakable.
   - **`.hero-water` & `.ether-band` canvases** (`hero.css`, `ether.css`, `hub.css`): hide decorative ASCII canvases (`display: none`) and restore `.hero[data-drawn] .hero-word { color: CanvasText; }` so `matt does` renders cleanly instead of colliding over canvas art.
   - **`birds1` range slider & play button** (`birds1.css`): add `border: 1px solid ButtonText` on `.play`, `background: ButtonText; border: 1px solid ButtonText` on `::-webkit-slider-runnable-track`/`::-moz-range-track`, and `background: Highlight; border: 2px solid ButtonText` on `::-webkit-slider-thumb`/`::-moz-range-thumb`.
   - **`.skip-link`** (`station.css`, `hub.css`, `birds1.css`): add `border: 2px solid CanvasText` in `forced-colors: active`.
   - (All CSS System Color keywords pass `check:tokens` without changes to `lib/design-tokens.js`.)
7. **Fix `.spell-out` horizontal clipping & `.hero .verb` 200% zoom wrapping (`static/hero.css:167,283`)**:
   - Change `.hero .spell-out` `white-space: pre;` → `white-space: pre-wrap; overflow-wrap: break-word;` (`hero.css:283`).
   - Change `.hero .verb, .hero .home-suno-sign, .hero .home-suno-sign a` `white-space: nowrap;` → `white-space: normal;` (or allow wrap below 400px / at 200% zoom) so `> invoke letterboxd` never clips inside `.hero-pin` at 200% text zoom on 320px.
8. **Fix `/watching/` modal dialog touch target, overlap & desktop scroll (`static/station.css:843-865,953-965,1256-1271`)**:
   - `.scene-source a` (`station.css:953`): add `display: inline-flex; align-items: center; min-height: var(--hit);` (fixes **22.8px → 44px** WCAG 2.5.8 failure).
   - `.scene-close` (`station.css:857`): change `background: transparent;` → `background: var(--black);` so scrolled review copy on mobile never bleeds through `close`.
   - `.scene.is-review .scene-copy` (`station.css:1269`): change `justify-content: center;` → `justify-content: safe center; overflow-y: auto;` so long reviews / 200% text zoom never clip `#scene-title` off the top.
9. **Fix `birds1` short-viewport & 200% text zoom clipping (`concepts/birds1/birds1.css:29-31,154-159`)**:
   - Allow vertical scrolling on short viewports / zoomed text: add `@media (max-height: 520px) { body { height: auto; min-height: 100dvh; overflow-y: auto; } .stage { min-height: 14rem; } }` (keeps full-bleed `100dvh` lock on normal portrait phones & desktops while preventing clipped controls on landscape phones and 200% zoom).
10. **Fix `.ether-veil` keyboard focus & reduced-motion gaps (`static/ether.css:128-137`, `concepts/hub.css:458-467`, `static/ether.js:349`)**:
    - Add `.ether-veil:focus-within { opacity: 1; filter: none; transform: none; }` in both `ether.css` and `hub.css` so focused off-band items are never invisible.
    - Add `@media (prefers-reduced-motion: reduce) { .ether-veil { opacity: 1; filter: none; transform: none; } .ether-rise { transition: none; } }` in `hub.css` (and `ether.css`), and in `ether.js:349` clear `.ether-veil` classes if `!motion.matches`.

### P2 — Polish, Readability & UX Improvements

11. **Fix mono heading line-height collisions (`static/station.css:89,305,437`, `concepts/hub.css:105`)**:
    - Bump `line-height` from `0.9` to `1.1` on wrapped mobile mono headings (`.sign`, `.home-suno-sign`, `.contact h2`, `.players h2`, `.contact a`, `.prize-line a`), keeping desktop single-line `.sign` tight (`1.0`).
12. **Improve link affordances & touch targets**:
    - `.sign a:hover, .sign a:focus-visible` (`station.css:100`, `hub.css:110`, `birds1.css:150`): add `text-decoration: underline; text-underline-offset: 0.08em;` so users discover the heading links back home.
    - `.hero .preview a` (`hero.css:212-222`): add `:hover, :focus-visible { color: var(--pink); }` (or `--bone`) and `line-height: 1.5;` (raises tap target from 22.4px to >=24px and adds a clear hover signal without conflicting with `station.css` assertions in `home-preview.test.js:76,78`).
    - `html[data-posters="off"] .film .film-open` (`station.css:1379`): add `min-height: var(--hit); align-items: center;` so text-list film rows hit a comfortable 44px touch target (currently ~22px).
    - `[data-axis-toggle][aria-disabled="true"]` (`station.css:571,646`): set `cursor: not-allowed;` (or `default`) and exclude `[aria-disabled="true"]` from the `:hover .poster-key` underline rule.
13. **Fix `@media (prefers-contrast: more)` across all stylesheets (`station.css:1056-1073`, `hero.css`, `ether.css`, `hub.css`, `birds1.css`)**:
    - Replace dead `.verb { border-top-width }` with `.verb-row { border-top-width: var(--line-thick); }` (when bordered), boost `--dim: var(--bone)` (18.33:1), `--veil: var(--black)` (opaque), and `--rule: currentColor` under `prefers-contrast: more`.
14. **Scroll affordance & touch polish**:
    - Add `-webkit-user-select: none; user-select: none; -webkit-touch-callout: none;` to `concepts/hub.css:382-398` `.ether-band` (parity with `ether.css:20-22`).
    - On `@media (hover: hover) and (pointer: fine) and (max-width: 1023px)`, show a subtle thin horizontal scrollbar on `.feed` (`scrollbar-width: thin; scrollbar-color: var(--dim) transparent;`) while keeping `scrollbar-width: none` on touch phones.
    - Consider raising `--type-setting` floor (`site/tokens.css:46`) from `0.5625rem` (9px) to `0.6875rem` (11px) or `0.75rem` (12px) for mobile legibility — coordinate with `test/poster-controls.test.js:76` and `test/visual/scale.spec.js:95-98` ratio checks.

### P3 — Automated Visual & Accessibility Test Guardrails to Add

1. **Expand `test/contrast.test.js`**:
   - Assert alpha-composited `--dim` over `--veil` over `--bone` >= 4.5:1.
   - Assert alpha-composited `--rule-control` on `#000000` >= 3.0:1.
   - Assert no `:focus-visible` rule across `static/*.css` and `concepts/**/*.css` sets `outline-color` equal to its polarity's `--field`.
   - Extend `lib/design-tokens.js:328` (or a test) to verify `concepts/hub.css` and `concepts/birds1/birds1.css` token compliance and resolved `--outline-focus`.
2. **Expand `test/visual/axe.spec.js`**:
   - Fail on **all** WCAG A/AA violations (or include `moderate`), not just `serious`/`critical`.
   - Add axe runs for: open `#scene` dialog (review & still modes), `/watching/` in `axis=down`, and `/` after submitting a spell (`.spell-out` populated).
3. **Add Playwright focus-ring & forced-colors checks in `test/visual/pages.spec.js` and `scale.spec.js`**:
   - Focus every interactive control type on every page (`a.skip-link`, `.socials a`, `a.verb`, `.sign a`, `.poster-switch`, `.scene-close`, `.scene-source a`, `birds1` `#field`, `.play` pressed & unpressed, `#volume`) via keyboard `Tab`, and assert computed `outlineWidth >= 2`, `outlineStyle !== 'none'`, AND `wcagContrast(outlineColor, bodyBackgroundColor) >= 3.0`!
   - Add landscape viewport (`667×375`) to `scale.spec.js` and assert `.bar` in `birds1` stays within `window.innerHeight` and `.spell-out` on `/` does not clip past `clientWidth`.
   - Add a `page.emulateMedia({ forcedColors: 'active' })` smoke test verifying `.poster-seg` active state distinction and `.hero-word` visibility.

---

## 5. Verification Method

Once dependencies are installed (`npm ci` and Playwright Chromium available), verify all observations and fixes with:

1. **Fast unit & contrast checks**:
   ```bash
   npm run test:fast
   ```
   Verify `test/contrast.test.js`, `test/design-tokens.test.js`, `test/home-ether.test.js`, `test/poster-controls.test.js`, `test/repo-rules.test.js`.
2. **Full build, HTML lint, token check, asset budget & all unit/integration tests**:
   ```bash
   npm run check
   ```
   Confirms `typecheck`, `build:offline`, `html-validate`, `check:assets` (within `asset-budget.json`), `check:tokens`, and `test:all` (including `test/accessibility.test.js`).
3. **Real-browser Playwright visual, reflow & axe-core suite**:
   ```bash
   npm run test:visual
   ```
   Runs `test/visual/axe.spec.js`, `test/visual/pages.spec.js`, and `test/visual/scale.spec.js` across `desktop` (1280×800) and `phone` (390×844).
4. **Manual / DevTools visual spot-checks** (required by `AGENTS.md`: *"Confirm user-visible work on the Pages preview, not fixtures alone"*):
   - Tab through all 5 pages (`/`, `/watching/`, `/unshared/`, `/unshared/birds1/`, `/404.html`) and open `#scene` dialog; confirm every focused element shows a high-contrast focus ring (never invisible against background).
   - Toggle Chrome DevTools Rendering → `Emulate CSS media feature forced-colors: active` and `prefers-contrast: more` and `prefers-reduced-motion: reduce`; verify active poster toggle state, `birds1` slider/play controls, and home hero heading.
   - Test 320×568, 390×844, 667×375 (landscape), and 200% text zoom (`html { font-size: 32px }`) with a submitted spell on `/` and a long review open on `/watching/`.

**Invalidation conditions**: Any change to `site/tokens.css` palette values, `lib/publish-unshared.js` CSS compilation, or `asset-budget.json` thresholds invalidates the exact contrast/size figures above and requires re-running `npm run check` and `npm run test:visual`.
