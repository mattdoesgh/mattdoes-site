# BRIEFING — 2026-12-24T23:25:00Z

## Mission
Read-only UX, interactive JS, navigation, touch/mobile, loading/error/empty states, and Cloudflare Pages / preview architecture audit of `mattdoes-site` for improving accessibility and UX.

## 🔒 My Identity
- Archetype: Explorer (Survey Explorer 2)
- Roles: teamwork_preview_explorer
- Working directory: /home/antigravity/mattdoesgh/mattdoes-site
- State folder: /home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_explorer_survey_2
- Original parent: cb3f7c7d1131c7ea6add500356d36a38
- Milestone: Survey Phase

## 🔒 Key Constraints
- Read-only investigation — do NOT modify source files, tests, or project config
- Write metadata/reports ONLY in own state folder
- Respect AGENTS.md rules: Home is the ether (glyphs on black, no explanation/flavor text/numbering/unfold or wipe animation, stable hover hit areas, clean phone layout); never invent watches/songs/posters (missing data omitted); confirm user-visible work on Pages preview, not fixtures alone; checks enforce rules (`npm run test:fast`, `npm run check`, `npm run test:visual`).

## Current Parent
- Conversation ID: cb3f7c7d1131c7ea6add500356d36a38
- Updated: 2026-12-24T23:25:00Z

## Investigation State
- **Explored paths**: `ORIGINAL_REQUEST.md`, `AGENTS.md`, `README.md`, `package.json`, `build.js`, `site.config.js`, `asset-budget.json`, `playwright.config.js`, `.htmlvalidate.json`, `.gitignore`, `.github/workflows/build.yml`, `site/*`, `static/*`, `concepts/**/*`, `lib/**/*`, `scripts/*`, `workers/**/*`, and key test suites (`test/accessibility.test.js`, `test/contrast.test.js`, `test/home-ether.test.js`, `test/home-preview.test.js`, `test/poster-controls.test.js`, `test/verbs.test.js`, `test/socials.test.js`, `test/unshared.test.js`, `test/ether-band.test.js`, `test/media.test.js`, `test/film-count.test.js`, `test/built-pages.test.js`, `test/page-type.test.js`, `test/repo-rules.test.js`, `test/asset-headers.test.js`, `test/headers-golden.test.js`, `test/visual/*`).
- **Key findings**:
  - Critical streaming bug in `static/poster-prefs.js:334-352` (MutationObserver disconnects when `<ol id="feed">` opens with no `DOMContentLoaded` fallback -> streaming films after disconnect lose `src`).
  - Broken no-JS progressive enhancement on `/watching/` (`img[data-src]` with no `src`, `opacity: 0` without `.is-in`, dead `.poster-controls`).
  - Complete keyboard parity failure on `/unshared/birds1/` (`birds1.js:1327-1333` only binds `+`/`-`; rotate/solo/reset are pointer-only) + `aria-pressed`+changing `aria-label` inversion + invisible pink-on-pink focus outline on `.play[aria-pressed="true"]:focus-visible`.
  - Systemic 1:1 invisible focus rings across polarities (`station.css:78,412,871,1025`, `hub.css:79,452`, `hub.css:121-131` obscured tile focus, `hero.css:257-268` spell input focus).
  - Home `/` UX issues: global `keydown` focus hijacking (`hero.js:804-809`), 1.9s delayed link navigation that stalls permanently if tab hidden (`hero.js:449-452, 732-740`), `--dim` contrast degradation over `--veil` + ~22px touch target + zero hover state on `.preview a`.
  - `/watching/` UX issues: modal stale-poster flash & blank posterless-still modal (`station.js:100-130`), missing `aria-live` on posters toggle (`poster-prefs.js:316-318`), desktop 6-col grid accidentally hijacked by bottom overscroll gesture (`poster-prefs.js:59-61`), `ether.js` veil race with reduced-motion toggle & keyboard Tab.
  - Cloudflare Pages architecture: 100% static Pages + 1 cron-only Worker (`mattdoes-rebuild`); PR previews reuse R2 posters via `HEAD`; `node_modules` not yet installed in workspace.
- **Unexplored areas**: Live Pages preview deployment URL / live runtime inspection (requires `npm ci` + browser / deployed preview).

## Key Decisions Made
- Mapped every recommendation against existing test assertions, `AGENTS.md`, `asset-budget.json`, design tokens, and strict CSP so implementation stays clean and regression-free.

## Artifact Index
- DISPATCH.md — Recorded dispatch instructions
- BRIEFING.md — Working memory (updated)
- handoff.md — Complete 5-component survey handoff report
