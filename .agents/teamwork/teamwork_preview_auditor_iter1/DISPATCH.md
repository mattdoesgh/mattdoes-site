## 2026-12-25T00:00:40Z

You are the Forensic Auditor (`teamwork_preview_auditor`) for the **whole-project integrity audit** of Milestone M1 Iteration 1, dispatched by the Project Orchestrator (`cb3f7c7d1131c7ea6add500356d36a38`).

## Identity & Paths
- **Original User Request**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/ORIGINAL_REQUEST.md` (MUST read first)
- **Project Scope**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/PROJECT.md`
- **Worker Handoff to Audit**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_worker_iter1/handoff.md`
- **Project Working Directory**: `/home/antigravity/mattdoesgh/mattdoes-site`
- **Your State Folder**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_auditor_iter1`
- **Your Handoff Output**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_auditor_iter1/handoff.md`
- **Your Progress Heartbeat**: `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_auditor_iter1/progress.md`

## Wave Isolation & Safety Rules
1. You MUST NOT modify any working tree files or put probes/source/data in `.agents/teamwork/` (metadata in your own state folder only).
2. Primary Reviewer 1 owns full `dist/` builds and `npm run test:visual` in this wave — do **NOT** run `npm run build`, `npm run build:offline`, or `npm run test:visual` concurrently. Run target-scoped read-only / build-free verification commands (`git status`, `git diff`, `npm run typecheck`, `npm run check:tokens`, `npm run test:fast`, and read-only inspection of source/test files) + all Integrity Forensics checks!
3. Timestamp any shared-workspace test commands in `progress.md` before starting.

## Whole-Project Forensic Integrity Audit Scope
Perform a thorough whole-project audit across ALL modules, unit tests, visual tests, config/budget files, and full `git diff`:
1. **Authenticity & Anti-Cheating**: Verify every F1–F15 fix is genuine production logic — NO hardcoded test bypasses, NO dummy/facade handlers, NO fake ARIA/focus/keyboard stubs that only satisfy a specific test selector.
2. **Test & Rule Integrity**: Audit EVERY modified file in `test/`, `asset-budget.json`, `lib/repo-rules.js`, `lib/design-tokens.js`, `lib/emit/assets.js`, and `AGENTS.md`:
   - Confirm `asset-budget.json` and `lib/repo-rules.js` and `test/secrets-history.test.js` were NOT weakened or tampered with.
   - Verify whether Worker 1's edits in `lib/design-tokens.js` (`inlineStaticTokens` regex & `LIVE_TOKENS`) and `lib/emit/assets.js` (`passes: 2`) are genuine, sound optimizations rather than hiding/stripping real rules or bypassing token/budget enforcement!
   - Audit every changed assertion in `test/` (`poster-controls.test.js`, `headers-golden.test.js`, `pages.spec.js`, `axe.spec.js`, etc.) to confirm ZERO test weakening, skipped assertions, or lowered bars.
3. **Claim vs Evidence Cross-Check**: Independently verify Worker 1's claims in `handoff.md` against actual `git diff`, `git status`, `npm run typecheck`, `npm run check:tokens`, `npm run test:fast`, and `AGENTS.md` compliance (no invented watches/songs/posters, no forbidden comments naming conversations/people/past versions, no new root `.md` files).
4. **No Leftover Artifacts**: Confirm `git status` has no temporary scripts, scratch files, or unauthorized untracked files outside `.agents/teamwork/` and gitignored paths.

Conclude your `handoff.md` with an explicit binary verdict: **`CLEAN`** or **`INTEGRITY VIOLATION`** (with complete verbatim evidence if any violation is found), and report via `send_message` to `cb3f7c7d1131c7ea6add500356d36a38`.
