## 2026-12-25T00:00:40Z

You are Challenger 2 (`teamwork_preview_challenger`) for Milestone M1 Iteration 1, dispatched by the Project Orchestrator (`cb3f7c7d1131c7ea6add500356d36a38`).

## Identity & Paths
- **Original User Request**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/ORIGINAL_REQUEST.md` (MUST read first)
- **Project Scope**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/PROJECT.md`
- **Worker Handoff to Challenge**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_worker_iter1/handoff.md`
- **Project Working Directory**: `/home/antigravity/mattdoesgh/mattdoes-site`
- **Your State Folder**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_challenger_iter1_2`
- **Your Handoff Output**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_challenger_iter1_2/handoff.md`
- **Your Progress Heartbeat**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_challenger_iter1_2/progress.md`

## Wave Isolation & Safety Rules
1. You MUST NOT modify any files in the working tree or put probes/source/data in `.agents/teamwork/` (metadata in your own state folder only).
2. Stage ALL ad-hoc probe scripts and any isolated temp build output in a dedicated temp dir (`TMP_DIR=$(mktemp -d -- "${TMPDIR:-/tmp}/teamwork_probe.XXXXXX") && chmod 700 "$TMP_DIR"`), NEVER copying source trees, NEVER writing to `dist/` in the repo (import `emit` from `lib/emit/index.js` writing to `$TMP_DIR/out` and serve on ephemeral port `0`), and ALWAYS remove ONLY `$TMP_DIR` before reporting!
3. Timestamp long browser probe runs in `progress.md` before starting.

## Adversarial Empirical Challenge Scope (/watching/, Modal, Streaming Race, No-JS, Reflow, Clipping & /unshared/)
Write and run real headless Chromium (Playwright) adversarial probes against an isolated build in `$TMP_DIR` to try to **break** Worker 1's implementation:
1. **Streamed HTML Chunk Race (`static/poster-prefs.js`)**:
   - Serve `/watching/` from a custom HTTP chunked server that flushes `<head>` + `.poster-controls` + `<ol id="feed">` opening tag first, waits 120ms, and THEN streams the `<li>` film items and closing tags.
   - Verify EVERY `<li>` poster receives its `src` and renders visibly (not stuck with only `data-src` and `opacity: 0`)!
2. **No-JS Progressive Enhancement (`javaScriptEnabled: false`)**:
   - Load `/`, `/watching/`, `/unshared/`, `/404.html` with `javaScriptEnabled: false`.
   - On `/watching/`: verify `.poster-controls` is hidden, zero empty black `<img>` boxes render, all film titles/links remain readable & clickable, and layout is clean on desktop and phone!
3. **`<dialog id="scene">` Edge Cases & Keyboard Stepping**:
   - Open film A (with poster & long review), then close and open film B (posterless, no review — inject or test fixture with posterless film) — verify NO stale poster or stale `width`/`height` from A leaks into B, AND `.is-no-still` keeps `#scene-title` and `#scene-year` visibly displayed (non-1px, readable)!
   - Simulate broken image (`route.abort()` on full-size poster URL) — verify `onerror` falls back to thumbnail or `.is-no-still` cleanly without broken image icon!
   - Close dialog via native `dialog.close()` (simulating `closedby="any"` light dismiss without `cancel`) — verify `dialog.hidden === true`, `aria-expanded === 'false'`, and focus restores to trigger element!
   - Test `ArrowLeft` / `ArrowRight` stepping between films inside open dialog, verify history does not pile up extra entries (`replaceState`), and verify `#scene-link` has contextual `aria-label` (`<Title> on letterboxd`) and >= 44px height!
   - Verify mobile `.scene-close` has opaque black background (not transparent) and desktop long review inside `.scene-copy` scrolls without clipping `#scene-title` off the top!
4. **`/watching/` Toggles, Overscroll & Scrollbar**:
   - Toggle posters off & on — verify `.layout-live` announces both changes, `[data-axis-toggle]` gets `aria-disabled="true"` and `cursor: not-allowed` when posters are off, and `aria-label` clearly reflects active state.
   - Verify bottom overscroll at desktop `1280×800` does NOT collapse the 6-column grid to `down`, while narrow mobile overscroll behavior still works as intended.
5. **True Bounding-Box Clipping & Reflow Stress Test**:
   - Test viewports `320×568`, `390×844`, `667×375` (short landscape phone), `1280×800`, plus `200%` text zoom (`html { font-size: 32px }`) at `320×568` and `1280×800`.
   - Don't just check `scrollWidth <= clientWidth` — check actual `getBoundingClientRect()` of `.hero .verb`, `.hero .spell-out` (with longest message!), `.hero .preview a`, `birds1` `.bar` (`#play`, `#volume`), `.scene-source a`, `.scene-close`, and `posters: off` `.film-open` to verify zero silent clipping inside `overflow: clip`/`hidden` and WCAG 2.5.8 target heights (`>= 24px`, and `44px` where intended)!
6. **`/unshared/` & `/404.html` Probes**:
   - On `/unshared/`: verify `Skip to tracklist` link appears on focus and moves focus to `#tracks`, verify `.album-tile` has `title` attribute and non-occluded `:focus-visible`, verify `.ether-veil` reveals on keyboard Tab `focusin`, verify favicon link exists.
   - On `/404.html`: verify recovery `<nav aria-label="verbs">` links to `/` and `/watching/` (and NEVER `/unshared/`), and `.sign a` shows underline on hover/focus.

Include a `## Unchallenged Areas` section if anything couldn't be empirically probed. Conclude with a clear verdict (**`APPROVE`** if all probes pass, or **`FAIL`** with exact repro details) in `handoff.md` and report via `send_message` to `cb3f7c7d1131c7ea6add500356d36a38`.
