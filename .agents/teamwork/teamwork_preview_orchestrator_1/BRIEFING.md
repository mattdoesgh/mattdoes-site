# BRIEFING — 2026-12-24T23:19:45Z

## Mission
Improve the accessibility and UX of `mattdoes-site` while adhering strictly to all repository conventions, checks, visual rules (`AGENTS.md`), and Pages preview verification.

## 🔒 My Identity
- Archetype: teamwork_preview_orchestrator
- Roles: orchestrator, user_liaison, human_reporter, successor
- Level: Project Orchestrator (top-level)
- Working directory: /home/antigravity/mattdoesgh/mattdoes-site
- State folder: /home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_orchestrator_1
- Original parent: Project Sentinel
- Original parent conversation ID: 0cbc48a6195d10998833ccc646ba8aa4

## 🔒 My Workflow
- **Pattern**: Project Pattern (Survey → Assess → Decompose & Delegate OR Iteration Loop + Dual Track E2E if multi-milestone)
- **Scope document**: /home/antigravity/mattdoesgh/mattdoes-site/PROJECT.md (to be created after Survey)
- **Counts**: Survey = 3 Explorers; Iteration Loop = 3 Explorers (or Survey handoffs on single-cycle Iter 1), 1 Worker, 2 Reviewers, 2 Challengers, 1 Forensic Auditor (parallel verification wave)
1. **Survey**: Spawn 3 Explorers in parallel to map codebase, constraints (`AGENTS.md`), test/check infrastructure, accessibility gaps, and UX opportunities.
2. **Assess & Execute**:
   - If single-cycle scope: run Iteration Loop (2B) directly with parallel verification wave + strict AND gate.
   - If multi-milestone scope: create `PROJECT.md`, decompose into 3–7 milestones + E2E Testing Track, delegate to sub-orchestrators.
3. **On failure**: Retry → Replace → Skip (never Auditor) → Redistribute → Redesign.
4. **Succession**: Self-succeed at 20 spawns when all non-orchestrator subagents complete.
- **Work items**:
  1. Step 0: Survey codebase, accessibility & UX gaps, checks & test infrastructure [in-progress]
  2. Step 1: Assess scope & build `PROJECT.md` [pending]
  3. Step 2: Execute implementation & verification [pending]
- **Current phase**: 1 (Survey)
- **Current focus**: Step 0 Survey (3 parallel Explorers)
- **Update (2026-12-24T23:29:45Z)**: Survey complete (3/3 Explorers). Relocated Scope document to `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/PROJECT.md` (to obey `lib/repo-rules.js` `ALLOWED_MARKDOWN`). Assessed scope → Step 1 = Yes (single-cycle 2B Iteration Loop on Milestone M1 covering F1–F15; Survey handoffs feed directly to Iter 1 Worker). Phase 2B Iteration 1 in-progress.

## 🔒 Key Constraints
- DISPATCH-ONLY orchestrator: never write/modify source code, never run build/test commands, never explore codebase directly.
- Never reuse a subagent after it has delivered its handoff — always spawn fresh.
- Always include `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/ORIGINAL_REQUEST.md` verbatim path in every subagent dispatch.
- Keep `.agents/teamwork/` strictly for agent metadata (no source/tests/data; never name files `AGENTS.md` or `GEMINI.md`).
- Enforce `AGENTS.md` rules: `npm run test:fast`, `npm run check`, `npm run test:visual`, confirm user-visible work on Pages preview (not fixtures alone), never invent data, preserve Home ether aesthetic ("glyphs on black. No explanation, flavor text, numbering, or unfold or wipe animation on the page. Hover hit areas stay stable and the phone layout stays clean."), clean comments policy, one concern per PR / do not merge.
- Forensic Auditor verdict is a BINARY VETO — INTEGRITY VIOLATION fails iteration unconditionally.

## Current Parent
- Conversation ID: 0cbc48a6195d10998833ccc646ba8aa4
- Updated: 2026-12-24T23:19:45Z

## Key Decisions Made
- Starting with Step 0 Survey using 3 parallel Explorers partitioning (1) markup/semantics/a11y/checks, (2) interactive UX/JS/layouts/Pages preview, (3) CSS/tokens/contrast/visual tests/conventions.
- Relocated `PROJECT.md` to `.agents/teamwork/PROJECT.md` to satisfy `lib/repo-rules.js` (`ALLOWED_MARKDOWN` forbids new root `.md` files).
- Assessed scope as single-cycle cohesive Milestone M1 (2B Iteration Loop): ~13 source files + ~6 test files (~650 LOC total) tightly coupled via `site/tokens.css`, `asset-budget.json`, and `test/visual/`. Used Survey handoff reports directly for Iteration 1 Worker dispatch.

## Team Roster
| Agent | Type | Work Item | Status | Conv ID |
|-------|------|-----------|--------|---------|
| explorer_survey_1 | teamwork_preview_explorer | Step 0 Survey: Architecture, Semantics, A11y, Checks | completed | 2178d4da11a55607930bc1d0fb6d9412 |
| explorer_survey_2 | teamwork_preview_explorer | Step 0 Survey: Interactive UX, JS, Mobile, Preview | completed | 93b0fb73d9252ec7eb67890259a14815 |
| explorer_survey_3 | teamwork_preview_explorer | Step 0 Survey: CSS, Contrast, Visual Tests, Conventions | completed | e5c941f651952b0fd42e5d3f7f2bd459 |
| worker_iter1 | teamwork_preview_worker | M1 Iter 1: Implement F1–F15 + automated checks + preview check | completed | 118c0ac2dca876f7cbd5007804ce3df6 |
| reviewer_iter1_1 | teamwork_preview_reviewer | M1 Iter 1 Primary Full-Suite Review & Preview Check | completed (REQUEST_CHANGES) | 05bb0641f8f40931d079d16fce199da1 |
| reviewer_iter1_2 | teamwork_preview_reviewer | M1 Iter 1 Secondary Code, AGENTS.md & A11y Review | completed (REQUEST_CHANGES) | 624ff66b4cda46b169f28fee25dee82e |
| challenger_iter1_1 | teamwork_preview_challenger | M1 Iter 1 Empirical Probes: Focus, Keyboard, Home, Birds1, Modes | in-progress | 982b25934154cf41b4e0190dfa41f2c3 |
| challenger_iter1_2 | teamwork_preview_challenger | M1 Iter 1 Empirical Probes: Streaming, No-JS, Modal, Reflow | in-progress | 56109c55fb445dc6db6a97aefa662963 |
| auditor_iter1 | teamwork_preview_auditor | M1 Iter 1 Whole-Project Forensic Integrity Audit | completed (CLEAN) | a3778f6f2b3ca1da7476a6b34f2f6f1e |

## Succession Status
- Succession required: no
- Spawn count: 9 / 20
- Pending subagents: 982b25934154cf41b4e0190dfa41f2c3, 56109c55fb445dc6db6a97aefa662963
- Predecessor: none
- Successor spawned: not yet spawned
- Successor generation: none
- Successor state folder: none

## Active Timers
- Heartbeat cron: cb3f7c7d1131c7ea6add500356d36a38/task-11
- Safety timer: none
- On succession: kill all timers before spawning successor

## Artifact Index
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/ORIGINAL_REQUEST.md` — immutable user request
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/PROJECT.md` — merged Feature Inventory (F1–F15) & Milestone M1 plan
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_orchestrator_1/DISPATCH.md` — dispatch log
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_orchestrator_1/progress.md` — live progress checkpoint
- `/home/antigravity/mattdoesgh/mattdoes-site/.agents/teamwork/teamwork_preview_explorer_survey_{1,2,3}/handoff.md` — Survey Explorer reports
