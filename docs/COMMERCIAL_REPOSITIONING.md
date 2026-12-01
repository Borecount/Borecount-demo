# Commercial repositioning delivery

## Implemented

- Replaced the homepage hero with the requested headline, supporting description and technical
  positioning. AI/API prepaid credits lead the page; the general-purpose double-entry positioning
  and other use cases remain explicit.
- Added grant → reserve → capture → release, balance-table tradeoffs, idempotency, concurrency,
  expiration, history, product boundaries and production limitations.
- Kept the marketing site in this repository. A static homepage and `/console.html` are built
  together by the existing Vite application, retaining CSS, domain, containers and CI/CD.
  The homepage does not initialize a sandbox or depend on JavaScript/backend responses.
- Added the first recommended AI/API credit wallet and an optional failed-execution guide using
  only existing APIs. Final capacity is 88 credits after 100 granted, 20 reserved, 12 captured,
  and 8 released. Both REST and Library paths are tested. Credit statements show reservation
  and release as well as financial postings. Existing five guides remain.
- Updated title, description, canonical, Open Graph and Twitter metadata; excluded the disposable
  console from indexing. Existing structured data: none. Future static articles need only files
  under `apps/web/public/articles/<slug>/index.html`; see README.
- Updated the main repository README with the problem, real service example, Quick Start,
  balance-table comparison, product boundaries, production limitations and other use cases.
- Audited public repository/npm metadata and supplied proposals in [PUBLIC_METADATA.md](PUBLIC_METADATA.md).
  Following user approval, both repositories now have the proposed descriptions, topics and homepage links.

## Changed files

In Borecount-demo:

- `README.md`
- `apps/web/index.html`
- `apps/web/console.html` (new console entry)
- `apps/web/src/App.tsx`
- `apps/web/src/components/LedgerIllustrations.tsx`
- `apps/web/src/operations.ts`
- `apps/web/src/styles.css`
- `apps/web/src/workflows.ts`
- `apps/web/vite.config.ts`
- `apps/web/vite.test.config.ts`
- `docs/CONSOLE.md`
- `docs/SALES_WALKTHROUGH.md`
- `docs/PUBLIC_METADATA.md`
- `docs/COMMERCIAL_REPOSITIONING.md`
- `scripts/build-public-docs.mjs`
- `scripts/demo-local.mjs`
- `scripts/start-test-api.mjs`
- `tests/e2e/credits.spec.ts`
- `tests/e2e/library.spec.ts`
- `tests/e2e/public-path.spec.ts`
- `tests/e2e/transfer.spec.ts`

In Borecount: `README.md` only, task commit `7315b98` on `codex/commercial-repositioning`.
Previously staged/working documentation edits were preserved and excluded using a separate
commit index. Unrelated existing files under `output/` in the demo were not staged.

## Verification

- Full `npm test` passed: 72 unit tests, exact OpenAPI/generated type verification, schema
  verification, both workspace typechecks, production Vite build, real-PostgreSQL integration,
  and 24 Playwright tests.
- New tests assert partial capture leaves 8 reserved, the final balance and statement close at
  88, reserve/release provenance is present, and failed execution restores available capacity.
  REST API and direct Library execution both pass.
- Existing wallet, marketplace, holds, grants/refunds, reconciliation, Swagger and sandbox
  tests pass. No ledger core, API contract, migration or financial invariant was changed.
- Static homepage passed at widths 1440, 390 and 320 with JavaScript disabled and backend routes
  blocked, without horizontal overflow or backend requests. Desktop/mobile screenshots were
  also visually inspected. Preview was local only; nothing was deployed.
- The README TypeScript example compiled against the demo's actual installed 0.8.0 API using
  `tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --skipLibCheck`.
- Homepage GitHub/document links returned HTTP 200. All 14 relative target paths in the main
  README task commit exist in that committed tree. Generated-guide link tests pass.
- Task diffs pass `git diff --check`, including main README commit `7315b98`. An unrelated
  documentation commit made concurrently in the main repository contains an existing extra
  blank line at EOF in `docs/integration/public-api-reference.md`; it was left unchanged.

The local Docker daemon did not respond; its forwarded PostgreSQL port reset connections.
Checks used the existing Homebrew PostgreSQL 16.16 binary in a temporary `/tmp` cluster bound
only to loopback port 55432, with the guarded `luxledger_demo_test` database. No project
infrastructure was added. The full command was:

```sh
DATABASE_URL_TEST=postgresql://luxledger@127.0.0.1:55432/luxledger_demo_test npm test
```

The expanded browser suite exceeded the default 20 sessions/hour in its first run. The test
launcher now permits 100 sessions (overridable); production limits are unchanged. Test Vite
configuration reuses the main config so real metadata substitutions are verified too.

## Manual actions and limitations

- Push and deployment are now authorized. The task was replayed on current main in an isolated
  release branch, preserving the newer ledger illustrations and adding AI scenario previews.
  Existing hosting/domain/CI configuration was retained.
- The user confirmed the existing public contact email is available; the CTA retains it.
- Publish package descriptions and updated individual npm READMEs in a separately authorized
  release. Changing the root README alone does not update published package READMEs.
- `/console.html` becomes public only after deployment. Existing root-domain links still lead
  to the homepage and its demo CTA.
- The static page tolerates failed backend requests while nginx is running. An API process exit
  can stop nginx via the existing supervisor; full service/container outages still affect the
  site. Independent hosting would require a separately scoped deployment change.
- Credits are simulated using existing USD/EUR assets, with 100 minor units per demo credit.
  No AI execution, pricing, metering, external payments or automated billing was added.
- The guide is a guided sequence, not a workflow engine. Execute each step before advancing;
  use a fresh sandbox to reproduce exactly 88 credits. Hosts own recovery of interrupted or
  ambiguous execution and captures, expiration scheduling and retry policy.
- Docker image/ingress checks were not run because Docker was unresponsive; container and
  ingress configuration were not changed. No claim of production acceptance is made.

Canonical evidence: [credit grants](https://github.com/Borecount/Borecount/blob/main/docs/product/credit-grants.md),
[invariants](https://github.com/Borecount/Borecount/blob/main/docs/product/invariants.md),
[idempotency](https://github.com/Borecount/Borecount/blob/main/docs/integration/idempotency.md),
[limitations](https://github.com/Borecount/Borecount/blob/main/docs/product/limitations.md),
and the pinned [OpenAPI](../openapi/openapi.yaml), corresponding application service input
contracts and existing demo request/library bridge. This was a targeted contract verification,
not another full source audit.
