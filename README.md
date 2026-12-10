# Borecount Demo

The runnable reference application for **the open-source credit ledger for AI and API products**.
Embeddable TypeScript double-entry ledger with PostgreSQL persistence.

[Website](https://borecount.dev/) · [Run the demo](https://borecount.dev/console.html) ·
[View on GitHub](https://github.com/Borecount/Borecount) · [Quick Start](#10–15-minute-quickstart)

## Start with the AI/API credit wallet

Choose the first, recommended guide in a **new sandbox**:

1. Grant 100 credits (`10000` minor units).
2. Reserve 20 before an AI request (`POST /v1/holds`).
3. Simulate actual usage of 12 credits in the host; no external AI call occurs.
4. Capture 12 (`POST /v1/holds/{id}/commit`, `amount_minor: "1200"`).
5. Release the unused 8 (`POST /v1/holds/{id}/void`).
6. Inspect `remaining_minor: "8800"`: the final balance is 88 credits.
7. Inspect credit statement history and grant allocations. The statement includes issuance,
   reservation, consumption and release, linked to source transactions and holds.

The existing USD/EUR assets simulate credits: 100 minor units = 1 demo credit, not a payment
or exchange rate. An otherwise unused credit account starts at zero; the separate ordinary
wallet still has its original opening funds. Repeating the guide with new references adds
new grants, so use **New sandbox** to reproduce exactly 88 credits. Execute each step before
choosing **Next step**; advancing the guide does not execute a request.

After funding, the **Failed AI request** guide reserves 20 and voids the entire hold. Available
capacity returns to its prior value and no usage transaction is posted. Failure is simulated
by skipping execution/capture. Wallet, Marketplace, Authorization & capture, Prepaid credits
and Finance guides remain available.

## Why not build your own balance tables?

A mutable balance alone cannot explain retries, concurrent spending or partial execution.
Borecount combines balanced postings, idempotency by stable references, transactional concurrency
protection, grant expiration and allocation lineage, and inspectable transaction history.
Hosts schedule explicit expiration operations and own database retry policy.

## Product boundaries and production limitations

Borecount handles the transactional ledger layer. Your application owns metering, pricing,
business spending policy, invoicing, external payments and deployment. It is not a complete
billing platform, payment processor, usage metering system, banking infrastructure, managed
cloud service or compliance-certified product.

The demo composes `@borecount/core`, Fastify, Drizzle, PostgreSQL and React. The checked-in
contract is [OpenAPI 0.8.0](openapi/openapi.yaml). Packages are pre-1.0; production acceptance
requires workload, concurrency, security, database-role and recovery checks. There is no
published throughput or high-availability guarantee. Public sandboxes accept simulated data
only, expire, and have no uptime guarantee. See upstream
[limitations](https://github.com/Borecount/Borecount/blob/main/docs/product/limitations.md)
and the [operations guide](docs/OPERATIONS.md).

## Website and console

The marketing site lives in this repository at `apps/web/index.html`; the interactive React
console starts at `apps/web/console.html`. Vite builds both into the existing static output.
The marketing page works with JavaScript disabled and makes no ledger API requests.
Optional analytics uses JavaScript and sends limited events only after explicit consent;
see [analytics configuration and privacy](docs/ANALYTICS.md).
It remains readable during an API/database outage while the web server is serving. A full Render
service/container outage still takes both offline: the existing supervisor and deployment remain
unchanged. Guides are copied into static build output as before.

Future SEO articles can be added as standalone HTML in `apps/web/public/articles/<slug>/index.html`,
linked from the homepage/guides, with their own title, description, canonical URL and Open Graph
metadata. Vite copies them verbatim; no router, new frontend or server rendering is required.
Use absolute canonical URLs and add new indexable pages to the sitemap generated in
`apps/web/vite.config.ts`. Builds generate `robots.txt` and `sitemap.xml` from
`VITE_PUBLIC_URL` (default: `https://borecount.dev/`). The sitemap includes the homepage,
Quick Start and guide index; the console retains `noindex,follow` and remains crawlable.
Unknown static paths return HTTP 404 in both nginx deployments.
Page previews use `apps/web/public/images/social-card.png`; its editable SVG source is adjacent.
The homepage currently uses standard metadata; no structured data was previously used.

Use the global **REST API / Library** switch to explore the same sandbox through either the public HTTP contract or direct library services. REST API mode sends actual `/v1/*` requests using the released OpenAPI payloads and responses. Library mode invokes allowlisted services on the demo server and shows method, arguments, example code, and result; JSON boundary values represent `bigint` and `Date` as strings. Both modes use the same isolated tenant, USD/EUR ledgers, and opening balances. The **API docs** link opens locally served Swagger UI with authenticated **Try it out** in a separate tab.

See [the console guide](docs/CONSOLE.md) for every scenario, endpoint family, and sandbox boundary.

The wider product guarantees and package boundaries are maintained in the upstream [Borecount documentation](https://github.com/Borecount/Borecount/tree/main/docs). This repository documents the behavior of the exact package set pinned by the demo.

## 10–15 minute quickstart

Use Node.js 22, npm 10+, Git and a running Docker engine with Compose v2.

```sh
git clone https://github.com/Borecount/Borecount-demo.git
cd Borecount-demo
npm ci
npm run setup
npm run demo
```

Setup creates `.env` and a private JWT secret, waits for PostgreSQL, and applies
migrations. Repeating setup preserves your configuration and data. Wait for
`Borecount demo is ready`, then open `http://localhost:5173/console.html`.

In another terminal, from the same directory:

```sh
npm run first-transaction
npm run credits-demo
```

The first command posts $10 and verifies retry idempotency, two entries and a
balanced trial balance. The second verifies grant 100 → reserve 20 → capture 12 →
release 8 and prints posted/reserved/available balances. Both use the published
TypeScript packages directly and create their own fresh local tenant on each run;
they work after setup even without the web app.

Press Ctrl+C to stop the app, then `npm run down` to stop PostgreSQL while keeping
data. See the [complete Quick Start](docs/QUICKSTART.md) for expected output,
configuration, library example locations and troubleshooting.

## Automated verification

Install the Playwright browser once:

```sh
npx playwright install chromium
```

Then run the complete verification pipeline:

```sh
npm test
```

The pipeline checks unit helpers, canonical OpenAPI equality, generated client types, schema drift, TypeScript, and the production build. It recreates only `luxledger_demo_test`, checks real `/v1` workflows (isolation, retries, rollback, partial captures, refunds, expiration, statements and reconciliation), then exercises the console, CSV import, Swagger execution, Library mode and mobile layout in Chromium. The test database guard rejects any `DATABASE_URL_TEST` whose database name is not exactly `luxledger_demo_test`.

Individual commands are `npm run test:unit`, `npm run verify:openapi`, `npm run test:integration`, and `npm run test:e2e`.

Tests live in `tests/unit/`, `tests/integration/`, and `tests/e2e/`. The `scripts/` directory contains setup, database preparation, and other supporting commands.

## Public evaluation deployment

[Public demo runbook](docs/PUBLIC_DEMO.md) covers the Render + Neon public deployment: managed HTTPS,
isolated roles/database, admission caps, scheduled daily cleanup, release checks and recovery.
Use simulated test data only. This profile is separate from the private sales setup below.

## Private hosted sales demo

The repository includes a provider-neutral container deployment with a same-origin nginx proxy,
production API settings and per-browser sandboxes.

- [Hosted demo runbook](docs/HOSTED_DEMO.md)
- [Five-minute sales walkthrough](docs/SALES_WALKTHROUGH.md)

The hosted profile is intended for guided sales calls behind HTTPS and access control. It is not
a public multi-tenant SaaS environment.

## Use the API from a private sandbox

Create a private session to get a SERVICE bearer for `/v1/*` calls. No bootstrap admin key is needed:

```sh
export BASE_URL=http://localhost:3000
SESSION="$(curl -fsS -c /tmp/borecount-sandbox.cookies \
  -H "Origin: $BASE_URL" -X POST "$BASE_URL/demo/session")"
export ACCESS_TOKEN="$(printf '%s' "$SESSION" | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).access_token')"
```

Send business requests with `Authorization: Bearer $ACCESS_TOKEN`. The token lasts 15 minutes;
renew it using `GET /demo/session` with the saved cookie. The session expires after eight hours.
Continue with the [scenario cookbook](docs/SCENARIOS.md) for public `/v1` examples.

## Continue evaluating

- [Integration guide](docs/INTEGRATION.md): auth, roles, wire conventions, pagination, and errors.
- [Scenario cookbook](docs/SCENARIOS.md): failure modes, bulk atomicity, reversal/correction, holds, backdating, and reconciliation.
- [Operations guide](docs/OPERATIONS.md): environment, probes, metrics, shutdown, migrations, and production limitations.
- [Architecture](ARCHITECTURE.md): package boundaries, tenancy, transactions, error mapping, and deployment.
- Upstream references: [product overview](https://github.com/Borecount/Borecount/blob/main/docs/product/overview.md), [ledger invariants](https://github.com/Borecount/Borecount/blob/main/docs/product/invariants.md), and [known limitations](https://github.com/Borecount/Borecount/blob/main/docs/product/limitations.md).
- Raw contract: `GET /openapi.yaml`; Swagger UI: `GET /docs` (its assets load from a public CDN).

Stop local services with `docker compose down`. Add `-v` only when you intentionally want to delete the demo database volume.

## Rebrand identities

Package names and active branding use Borecount. Existing database names/users,
Docker volumes, reset guards and backup identities remain unchanged. The public demo domain is `https://borecount.dev/`; it must be connected in Render
and Cloudflare before use. The Render service address is `luxledger-demo.onrender.com`.

Set `VITE_PUBLIC_URL=https://borecount.dev/` in the Render service environment before
building to configure the public URL in page metadata (this is also the default).
Changing it requires a new build. Local Vite commands read it from the root `.env`.
`Dockerfile.render` accepts the same variable as a build argument.
API requests use relative same-origin paths and need no separate API URL.
