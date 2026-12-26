# BRIEFING — 2026-12-24T23:25:00Z

## Mission
Perform a read-only survey of `mattdoes-site` focusing on Site Architecture, Semantic HTML/Markup, Accessibility (WCAG/ARIA/Keyboard/Screen-Reader), and Checks/Test Infrastructure, producing an evidence-backed report and prioritized fix strategy in `handoff.md`.

## 🔒 My Identity
- Archetype: Explorer (`teamwork_preview_explorer`)
- Roles: Investigation, Synthesis
- Working directory: `/home/antigravity/mattdoesgh/mattdoes-site`
- State folder: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_explorer_survey_1`
- Original parent: `cb3f7c7d1131c7ea6add500356d36a38`
- Milestone: Survey

## 🔒 Key Constraints
- Read-only investigation — do NOT modify source files, tests, or project config.
- Write metadata/reports ONLY in `.agents/teamwork/teamwork_preview_explorer_survey_1/`.
- Follow `AGENTS.md`: checks enforce rules; never invent watches/songs/posters; Home is the ether (glyphs on black, no explanation/flavor text/numbering/unfold or wipe animation, stable hover hit areas, clean phone layout); comments only for browser quirks/CSP/spec/security invariants.
- Report exact file paths and line numbers for all observations.

## Current Parent
- Conversation ID: `cb3f7c7d1131c7ea6add500356d36a38`
- Updated: not yet

## Investigation State
- **Explored paths**: `ORIGINAL_REQUEST.md`, `package.json`, `AGENTS.md`, `README.md`, `build.js`, `site.config.js`, `site/*`, `static/*`, `concepts/*`, `lib/emit/index.js`, `lib/emit/assets.js`, `lib/emit/feeds.js`, `lib/suno-songs.js`, `lib/publish-unshared.js`, `lib/repo-rules.js`, `lib/design-tokens.js`, `lib/csp-policy.js`, `lib/asset-budget.js`, `scripts/check-asset-budget.js`, `scripts/pages-prebuild.sh`, `scripts/visual-preflight.js`, `.htmlvalidate.json`, `playwright.config.js`, `asset-budget.json`, `.github/workflows/build.yml`, and all key tests (`accessibility`, `contrast`, `built-pages`, `home-ether`, `home-preview`, `ether-band`, `poster-controls`, `media`, `unshared`, `publish-unshared`, `socials`, `suno-songs`, `verbs`, `page-type`, `wave-scope`, `film-count`, `repo-rules`, `asset-contract`, `design-tokens`, `visual/{axe,pages,scale,prepare}`).
- **Key findings**:
  - 6 invisible 1.00:1 focus outlines across dark/flip pages (`station.css`, `hub.css`, `birds1.css`) + suppressed focus outline on Home spell input (`hero.css:257-260`).
  - WCAG 2.1.4 Character Key Shortcuts violation in `static/hero.js:804-809` (single printable keys hijack focus from links/body to spell input).
  - WCAG 2.1.1 Keyboard violation + ARIA anti-pattern on `/unshared/birds1/`: canvas only supports `+/-` zoom (no keyboard rotate/solo/reset despite `aria-label` promising drag-rotate & tap-solo) and missing ARIA `role`; play button swaps BOTH `aria-label` (`play`↔`stop`) AND `aria-pressed` (`false`↔`true`).
  - `/watching/` poster controls: `layout across down` `aria-pressed` is ambiguous to screen readers; `posters` toggle never announces via `.layout-live`; `<a>` film openers open modal dialog on click/Enter but not Space; `<dialog>` lacks `close` event listener safeguard for `closedby="any"`.
  - `ether.js` `.ether-veil` can trap keyboard-focused items at `opacity: 0` (bottom `-4%` rootMargin + no `:focus-within` or reduced-motion CSS override); `/unshared/` `.album-tile` focus rings clipped by zero-gap siblings and duplicates 24 song links back-to-back (48 tab stops before `birds1`).
  - Test gaps: `test/visual/axe.spec.js` ignores moderate/minor violations, never scans open modal dialogs or `layout: down`, and runs only with `reducedMotion: 'reduce'`; `node_modules/` not installed in sandbox yet.
- **Unexplored areas**: Live rendered Pages preview and live Chromium visual/axe run (deferred until `npm ci` + Playwright Chromium install during implementation/verification).

## Key Decisions Made
- Categorized findings into P0 (WCAG A/AA blockers), P1 (screen-reader/keyboard UX & dialog/navigation clarity), P2 (progressive enhancement & test-gate hardening).
- Assessed scope: fits well in 1–2 focused milestones (or 2 clean single-concern PRs per `AGENTS.md`: Milestone 1 = Core Accessibility Fixes + Check Enforcement; Milestone 2 = UX Polish & Interactive Affordances).

## Artifact Index
- `.agents/teamwork/teamwork_preview_explorer_survey_1/DISPATCH.md` — Recorded dispatch instructions
- `.agents/teamwork/teamwork_preview_explorer_survey_1/BRIEFING.md` — Working memory
- `.agents/teamwork/teamwork_preview_explorer_survey_1/progress.md` — Liveness heartbeat
- `.agents/teamwork/teamwork_preview_explorer_survey_1/handoff.md` — Complete structured survey report
