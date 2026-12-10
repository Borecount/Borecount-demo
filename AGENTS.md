# Borecount Demo

This repository hosts the reference API (`apps/api`) and web demo (`apps/web`).
Read applicable local instructions before editing. Preserve existing uncommitted changes.

## Code Navigation

- Activate the current checkout/worktree in Serena (registered project: `borecount-demo`) and read
  its initial instructions. Prefer symbol overview, symbol lookup, and reference tools for code.
- Use `rg` for literal text, documentation, and configuration searches. Use existing semantic tools
  rather than writing ad hoc code parsers.
- If Serena is unavailable or results are incomplete, state the fallback and verify the affected
  scope with targeted searches. References are not proof of completeness across packages or repositories.
- Keep secrets, dependencies, generated builds, caches, and local output out of navigation results
  and commits; follow `.serena/project.yml` exclusions. Never read or publish `.env` values.

## Verification

- Serena does not replace typechecks or tests. For code changes, run `npm run typecheck` and
  `npm run test:unit`, plus the applicable contract, build, integration, or end-to-end checks
  described in `package.json` and the existing project documentation.
- For documentation/configuration-only changes, run `git diff --check` and inspect the exact diff.
- Do not commit or push without authorization; do not stage unrelated work.
