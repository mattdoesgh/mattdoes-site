# BRIEFING — 2026-12-24T23:59:00Z

## Mission
Implement all 15 accessibility and UX improvements (F1–F15) for `mattdoes-site` per `PROJECT.md`, add automated test enforcement, and verify with full check, visual, and real non-fixture preview suites.

## 🔒 My Identity
- Archetype: teamwork_preview_worker
- Roles: implementer, qa, specialist
- Working directory: /home/antigravity/mattdoesgh/mattdoes-site
- State folder: /home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_worker_iter1
- Original parent: cb3f7c7d1131c7ea6add500356d36a38
- Milestone: M1 (Iteration 1)

## 🔒 Key Constraints
- Obey AGENTS.md 100%: Home is glyphs on black (no explanation, flavor text, numbering, unfold/wipe animations); comments only name browser quirk, CSP constraint, spec rule, or security invariant; never invent watches/songs/posters.
- Stay within `asset-budget.json`, token checks, HTML validation, TypeScript, repo-rules (no new `.md` files at repo root).
- Keep `.agents/teamwork/` strictly for metadata; never put source/tests/data there.
- No cheating, no hardcoding, no weakening tests without documenting accessibility anti-pattern rationale.
- Verify real non-fixture preview (`npm run build` online + preview) in addition to `test:fast`, `check`, and `test:visual`.

## Current Parent
- Conversation ID: cb3f7c7d1131c7ea6add500356d36a38
- Updated: 2026-12-24T23:59:00Z

## Task Summary
- **What to build**: Features F1–F15 across `site/`, `static/`, `concepts/`, `lib/`, and `test/`.
- **Success criteria**: `npm run test:fast`, `npm run check`, `npm run test:visual`, and real non-fixture preview verification all pass cleanly.
- **Interface contracts**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/PROJECT.md`
- **Code layout**: Existing `site/`, `static/`, `concepts/`, `lib/`, `test/` structure.

## Key Decisions Made
- Fixed `:root` `--outline-focus` polarity inheritance in `concepts/hub.css` and `concepts/birds1/birds1.css` using `outline: var(--line-thick) solid var(--focus)` (preserving static token inlining in `station.css` and raw-HTML compatibility in `concepts/`).
- Fixed dead custom-property stripping regex in `lib/design-tokens.js` (`*/` before declarations) and added repeated spacing/hit tokens to `LIVE_TOKENS`, plus 2-pass terser compression and local DOM aliases in static JS to fit all F1–F14 additions cleanly inside unmodified `asset-budget.json` (`total JS 34 KB / 34 KB`, `total CSS 34.9 KB / 35 KB`).
- Scoped `poster-prefs.js` Early Hints preload to `/watching/` and dropped unused Anton font preload from `/*/` (without mentioning `/unshared/` in `_headers`, preserving `test/verbs.test.js:206`).
- Updated toggle `aria-label` on `/watching/` to `'posters on off: on|off'` and `'layout across down: across|down'` (WCAG 2.5.3 + unambiguous screen-reader state) and coordinated assertions in `test/poster-controls.test.js` & `test/visual/pages.spec.js`.
- Verified real non-fixture build (`npm run build`: 10 real Letterboxd watches, 9 unique real `media.mattdoes.online` posters returning HTTP 200 `image/jpeg`, 24 real Suno covers) in Chromium under real CSP with 0 axe violations, 0 errors, and 0 overflow.

## Change Tracker
- **Files modified**: 26 files (`site/tokens.css`, `site/render.js`, `lib/design-tokens.js`, `lib/emit/assets.js`, `lib/suno-songs.js`, `static/_headers`, `static/station.css`, `static/station.js`, `static/ether.css`, `static/ether.js`, `static/hero.css`, `static/hero.js`, `static/poster-prefs.js`, `concepts/hub.js`, `concepts/hub.css`, `concepts/birds1/index.html`, `concepts/birds1/birds1.css`, `concepts/birds1/birds1.js`, `test/accessibility.test.js`, `test/contrast.test.js`, `test/headers-golden.test.js`, `test/home-ether.test.js`, `test/poster-controls.test.js`, `test/visual/axe.spec.js`, `test/visual/pages.spec.js`, `test/visual/scale.spec.js`).
- **Build status**: PASS (`typecheck`, `build:offline`, `build`, `lint`, `check:assets`, `check:tokens`).
- **Pending issues**: `test/secrets-history.test.js` fails only because the sandbox clone is shallow (`git rev-parse --is-shallow-repository` === `true`); documented in Caveats of `handoff.md`.

## Quality Status
- **Build/test result**: `test:fast` 66/66 PASS; all non-shallow unit tests 152/152 PASS; `test:visual` 41/41 PASS (11 viewport-scoped skips, 0 failures); real non-fixture preview 10/10 PASS.
- **Lint status**: `html-validate "dist/**/*.html"` 0 errors, 0 warnings; `check:tokens` 0 violations; `check:assets` PASS (`34 KB / 34 KB` JS, `34.9 KB / 35 KB` CSS).
- **Tests added/modified**: Added unit + browser tests covering F1–F15 across 8 test files.

## Artifact Index
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/PROJECT.md` — Feature inventory F1–F15 and acceptance criteria
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_worker_iter1/progress.md` — Liveness heartbeat
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_worker_iter1/handoff.md` — Final 5-component handoff report
