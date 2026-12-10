# Public metadata proposal

The repository descriptions, topics and homepage links below were applied on 2026-12-01 following user approval. Package metadata remains a proposal; no npm release was authorized.

## GitHub repositories

| Repository | Proposed description |
| --- | --- |
| Borecount/Borecount | The open-source credit ledger for AI and API products. Embeddable TypeScript double-entry accounting with PostgreSQL, reservations and auditable history. |
| Borecount/Borecount-demo | Run Borecount's AI/API prepaid credit wallet: grant, reserve, capture and release. Interactive REST and TypeScript demo with PostgreSQL. |

Main topics: `ledger`, `double-entry-accounting`, `typescript`, `postgresql`, `prepaid-credits`,
`credit-wallet`, `ai-saas`, `api-products`, `developer-tools`, `open-source`.
Demo topics: `borecount`, `ledger`, `prepaid-credits`, `ai-saas`, `typescript`, `fastify`, `react`,
`postgresql`, `demo`.

Before this update on 2026-12-01, the public main repository description was "financial core infrastructure";
the demo said "Demo Fastify application using LuxLedger packages from npm."
Sources: [main repository](https://github.com/Borecount/Borecount),
[demo repository](https://github.com/Borecount/Borecount-demo).
Both repository descriptions and topics are now updated. Keep historical database, migration, backup
and existing Render service identifiers unchanged.

## Package descriptions and npm README links

| Package | Proposed description |
| --- | --- |
| @borecount/core | TypeScript double-entry ledger primitives and services for prepaid credits, wallets and auditable balance changes. |
| @borecount/postgres-adapter | PostgreSQL persistence for Borecount: transactional postings, credit grants, reservations and ledger history using Drizzle. |
| @borecount/http | Framework-neutral HTTP contracts and OpenAPI for the Borecount double-entry credit ledger. |
| @borecount/fastify-routes | Fastify routes for Borecount's double-entry ledger, credit grants and reservation workflows. |
| @borecount/express-routes | Express routes for Borecount's double-entry ledger, credit grants and reservation workflows. |

Existing package manifests point `repository.url` to `Borecount/Borecount` and identify each
package directory. Their `files` lists include README.md. Preserve these identities. When a
package release is separately authorized, ensure each shipped README has absolute links:

- Website: https://borecount.dev/
- Runnable demo: https://borecount.dev/console.html
- Quick Start: https://github.com/Borecount/Borecount#try-borecount-self-hosted
- Integration: https://github.com/Borecount/Borecount/blob/main/docs/integration/README.md
- Limitations: https://github.com/Borecount/Borecount/blob/main/docs/product/limitations.md
- Optional manifest `homepage`: https://borecount.dev/

Do not assume the repository root README replaces package READMEs on npm. npm displays the
README shipped with the individual package. The public registry API was checked on 2026-12-01 for all five packages: core/http/Fastify/Express
are 0.8.0 and postgres-adapter is 0.8.1. Descriptions match the current local manifests;
registry `homepage` points to `https://github.com/Borecount/Borecount#readme`. None of the five
registry README bodies contains a `borecount.dev` link or a current LuxLedger brand mention.
Sources: [core](https://registry.npmjs.org/@borecount%2fcore),
[http](https://registry.npmjs.org/@borecount%2fhttp),
[PostgreSQL](https://registry.npmjs.org/@borecount%2fpostgres-adapter),
[Fastify](https://registry.npmjs.org/@borecount%2ffastify-routes),
[Express](https://registry.npmjs.org/@borecount%2fexpress-routes).
The rendered npm website returned HTTP 403 to the web reader; registry content was used instead.
No package manifest, lockfile, package version or registry content was changed.

## Website metadata

Implemented title: **Borecount — Open-source credit ledger for AI and API products**.
Description: **Reserve credits before execution, capture actual usage costs and release unused
funds. Embeddable TypeScript double-entry ledger with PostgreSQL persistence.**

The static homepage includes canonical URL, Open Graph title/description/type/URL and Twitter
large-image metadata with a shared 1200×630 PNG preview. Public HTML pages use an SVG favicon;
the Quick Start and guide index also have page-specific metadata. Builds generate `robots.txt`
and a sitemap containing the homepage, Quick Start and guide index.
`VITE_PUBLIC_URL` retains the existing deployment convention and defaults to
`https://borecount.dev/`. The console is `noindex,follow`. No structured data was previously used;
none was added, avoiding unsupported ratings, offers or service claims.

## Manual follow-up and limits

- Push and deployment are authorized for this website/demo update; verify the released revision after deployment.
- The user confirmed that herman.klushin@gmail.com is available for the architecture CTA. No message was sent.
- The new `/console.html` link is local until this commit is deployed. Existing root-domain links
  continue to resolve to the homepage, which exposes Run the demo.
- Publish revised individual npm READMEs/descriptions only in a separately authorized release.
- Existing Render supervision stops all processes when a child exits. Static content tolerates
  API/database request failures while nginx remains up, but not a full service/container outage.
- Future articles can use `apps/web/public/articles/<slug>/index.html`, with page-specific SEO
  metadata. Add their canonical URLs to the sitemap in `apps/web/vite.config.ts`.
  No new frontend or hosting is needed.
