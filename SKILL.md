# Repository Analysis Skill (workspace-scoped)

Purpose
- Provide a repeatable, high-signal workflow for an agent to analyze an entire repository and produce actionable findings, fixes, and follow-ups.

Scope
- Workspace-scoped: intended to run against the open repository at the workspace root.
- Non-invasive by default: reads files, runs static checks; only applies patches when explicitly authorized.

Prerequisites
- Node/npm or Python available when the repo includes corresponding toolchains.
- Permission to edit the repository if automated fixes are allowed.

Step-by-step workflow
1. Discover: detect languages, package manifests, and repo layout (monorepo vs single app).
2. Inventory: list important files and folders (entry points, server, client, tests, CI config, db migrations).
3. Static checks: run linters, type-checkers, and formatters if configured; static-parse for TODOs, FIXME, and commented-out code.
4. Tests & build: if safe and available, run `npm test` / `npm run build` (or equivalent); capture failures and flaky tests.
5. Dynamic checks: search for console/logging statements, obvious secrets (quick scan), and large diffs.
6. Architecture mapping: extract services, controllers, routes, API surface, and data stores; produce a dependency map.
7. Issue generation: convert findings into concrete issue candidates (bug, improvement, test gap, security concern).
8. Automated fixes (optional): propose minimal, reversible patches; run tests locally and attach results.
9. Report: summarize findings, certainty level, and actionable next steps.

Decision points & branching logic
- If CI is present and passes, prefer following CI steps instead of local builds.
- If tests are missing or slow, prioritize adding small smoke tests or targeted static analysis.
- If repo uses multiple languages, analyze each in-language-only (do not attempt cross-language builds by default).
- If automated fixes change >5 files or a package manifest, require explicit user confirmation.

Quality criteria / completion checks
- All runnable tests that were executed pass.
- Lint and type checks return no new errors for applied fixes.
- No new secrets or credentials are introduced by patches.
- Each suggested issue includes reproduction steps and a confidence score.

Ambiguities & prompts for clarification
- Should the agent run tests/builds automatically, or only when the user approves per-run? (default: ask)
- Are automated commits/PRs allowed, or should the agent only output patches for manual review? (default: manual)

Example prompts to invoke this skill
- "Run repository analysis and produce a short report with candidate issues."
- "Scan the repo for obvious performance problems and propose fixes; do not apply changes." 
- "Find all failing tests and create minimal patches to fix them; run tests locally after applying." 

Outputs produced by the skill
- Structured summary (JSON) including: repo metadata, discovered tech stack, list of findings, suggested issues, and proposed patches (diffs).
- Human-readable report with prioritized recommendations and next steps.

How to iterate
1. Run the skill against the repo.
2. Review the generated findings and mark false positives.
3. Re-run with narrower scope (specific folder or feature) until confidence is high.

Implementation notes for agents
- Prefer file-based static analysis and only run dynamic commands when toolchain detection succeeds.
- Capture command outputs and include them in the report; truncate very large outputs and link to artifacts.
- When creating patches, use atomic diffs and include test runs as part of the patch metadata.

Related customizations to add next
- A `TEST_STRATEGY.md` template for adding smoke tests before automated fixes.
- A `PATCH_POLICY.md` that defines when the agent can open PRs automatically.

Created: workspace SKILL.md

