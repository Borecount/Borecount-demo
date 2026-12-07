# Local Quick Start

Use Node.js 22, npm 10+, Git and a running Docker engine with Compose v2 supporting
`docker compose up --wait`. The commands below target macOS and Linux.

```sh
git clone https://github.com/Borecount/Borecount-demo.git
cd Borecount-demo
npm ci
npm run setup
npm run demo
```

Setup creates `.env` with a random JWT secret, starts PostgreSQL 16, waits for it,
and applies the checked-in demo migrations. Existing configuration and data are
preserved. An unchanged example JWT placeholder is replaced; a custom secret is
never overwritten. No commercial account or bootstrap ADMIN key is required.

Wait for `Borecount demo is ready`, then open `http://localhost:5173/console.html`.
The console creates a private sandbox with its own accounts and opening balances.

In a second terminal, from the same directory:

```sh
npm run first-transaction
npm run credits-demo
```

The first command posts $10, repeats the identical request, checks two entries and
verifies that debits equal credits. Expected result:

```text
Transaction posted: $10.00 (<generated ID>)
Retry: no duplicate. Entries: 2. Debits equal credits.
```

The second command uses the public library services to grant 100 credits, reserve
20, capture 12, and release 8. Expected values in demo credits:

| Step | Posted | Reserved | Available |
| --- | ---: | ---: | ---: |
| Grant | 100 | 0 | 100 |
| Reserve | 100 | 20 | 80 |
| Capture | 88 | 8 | 80 |
| Release | 88 | 0 | 88 |

The scripts assert every row and retry each hold operation without duplicating it.
Partial capture does not release the remainder automatically. `remainingMinor`
is the posted credit capacity; it includes reserved value. Use `availableMinor`
from the balance read to inspect spendable capacity. CREDIT-side signed postings
are normalized for display by these examples. Scale 2 means 100 minor units per
demo credit; no external payment or AI call occurs.

Both CLI examples work after `setup` without starting the web app. Each run creates
a fresh local tenant, separate from the browser sandbox, so the results stay
repeatable. Source files are in `examples/first-transaction.ts`,
`examples/credits-demo.ts` and `examples/local-ledger.ts`. They use only published
packages. Onboarding credentials are intentionally disposable in these examples.

## Stop and resume

Press Ctrl+C in the terminal running `demo` to stop API and frontend. Then:

```sh
npm run down
```

This stops PostgreSQL and retains its volume. `npm run demo` resumes the app.
Never add `-v` to a Compose shutdown unless you intend to delete that project's data.

## Configuration and troubleshooting

- Run commands from the repository root. `.env` is loaded by the local commands.
- Change `PORT` (API, default 3000) and `WEB_PORT` (frontend, default 5173) if
  occupied. The frontend proxy follows `PORT`.
- To change the local database port, change the port in `DATABASE_URL`; setup
  passes it to Compose as `BORECOUNT_DB_PORT`. The default local Compose database
  is `luxledger`, with user/password `luxledger`.
- Stop other applications occupying the database port before setup. A container
  health failure or port conflict stops setup instead of racing migrations.
- If Docker is unavailable, start Docker Engine and rerun setup.
- An incompatible old migration history produces an explicit error. Back up any
  data you need before recreating a disposable database; setup never resets it.
- The reference app intentionally retains its existing combined migration history.
  Do not generate or replace its library migrations when following this guide.
- `BORECOUNT_ENV_FILE` can select an alternate local configuration file. Environment
  variables override file values. CI uses this with a unique Compose project and
  volume to test a cold start without touching a developer database.

These commands are for local evaluation, not deployment. They require a loopback
development database named `luxledger`. The local reference app uses a trusted
database owner for both provisioning and financial examples. For deployment use
separate runtime/provisioning/migration roles and the upstream
[security runbook](https://github.com/Borecount/Borecount/blob/main/docs/integration/self-hosted-security.md).

Run `npm run test:quickstart` to exercise the documented setup, both examples,
custom API/frontend ports, browser sandbox provisioning, shutdown and restart
against an isolated disposable database. It requires Docker and removes only its
own uniquely named test volume.
