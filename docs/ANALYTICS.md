# Optional website analytics

Umami Cloud Hobby is the launch default: $0, one website, 100,000 events/month,
six-month analytics retention. Pageviews and custom events share that quota.
No custom event properties or session properties are sent. There is no new
server, database, SDK dependency, paid trial or GA fallback running alongside it.
Check current [pricing](https://umami.is/pricing) before activation. Do not opt
into a paid trial or upgrade; Hobby has no paid overage tier in the pricing table.
At the quota, accept incomplete reporting or disable the ID instead of upgrading.
Check the dashboard before launch and after a traffic spike; do not assume email
quota alerts or API access are available on Hobby. GA should only be reconsidered
if this quota is insufficient: it adds consent/configuration work and does not
remove GDPR or international-transfer obligations.

## Activate in production

1. Register at <https://cloud.umami.is/signup>, verify email, select **EU** data
   storage during setup and keep the **Hobby** plan. Region cannot be changed in
   account settings afterwards. No account or payment details are embedded here.
2. Add the website `borecount.dev`; copy its website UUID, not an API key. The
   public tracker endpoint is `https://cloud.umami.is/script.js`.
3. Review [DPA](https://umami.is/dpa), [subprocessors](https://umami.is/subprocessors)
   and transfer safeguards. The DPA is incorporated into the service agreement;
   retain evidence of the accepted terms. EU storage does not imply EU-only
   processing. Confirm the controller identity/contact in `/privacy.html` and
   whether any additional local disclosures are required before enabling.
4. On Render's `borecount-demo` service, set the public build variable
   `VITE_UMAMI_WEBSITE_ID=<website UUID>`. Dockerfiles declare the build ARG and
   the Blueprint documents the variable. **Rebuild and deploy**; changing only
   the runtime environment does not alter static assets. No extra service,
   database, subscription, DNS or proxy change is required. Auto-deploy is off.
5. In a fresh browser on `https://borecount.dev`, verify no Umami requests before
   acceptance or after rejection. Accept, confirm one pageview, then exercise
   the six events and inspect payloads. Withdraw using Analytics preferences;
   further requests must stop. Repeat with DNT/GPC and a blocked tracker.
   Confirm the visit and UTM attribution in Umami; local tests cannot prove
   real ingestion without the registered website and deployed configuration.

Disable by clearing the build variable and rebuilding. A malformed nonempty ID
fails the build; a missing ID leaves analytics disabled. The tracker also rejects
non-HTTPS and hosts other than `borecount.dev`, so development and previews do
not pollute the dashboard. Do not manually inject a second tracker or Tag Manager.

## Collection boundary

- HTML landing page and HTML guide index: one pageview per document after consent.
- Console, API, Swagger, raw Markdown, privacy page and unknown routes: no analytics.
  `demo_open` and `docs_open` count entry clicks, not actions inside those tools.
- `github_click`, `npm_click`, `docs_open`, `quickstart_open`, `demo_open` are
  fixed CTA names. `install_command_copy` fires only after copying the static
  command succeeds. Nothing reads existing clipboard contents.
- Before-send reconstructs a small payload: website UUID, fixed public hostname,
  approved page path and UTM labels, grouped referrer, optional approved event
  name. Titles, arbitrary paths/queries/fragments, event data, user IDs, form
  inputs, balances, transactions, error details and session properties are dropped.
- UTM **values** are deliberately allowlisted in `apps/web/public/analytics.js`,
  not merely checked with a regex. Unknown values are discarded. Example launch URL:
  `https://borecount.dev/?utm_source=producthunt&utm_medium=referral&utm_campaign=product_hunt_launch&utm_content=first_comment`.
  Extend only with reviewed non-personal public campaign labels, never customer IDs.
- Known referring sites retain only the public hostname. Unknown sites are grouped
  as `other.invalid`; paths, credentials, query strings and fragments are discarded.
  Missing/blocked browser referrers cannot be reconstructed; use UTM launch links.
- Explicit opt-in everywhere; no reliance on a blanket cookieless consent exemption.
  Equal accept/reject controls, revocation, 180-day local preference with no visitor
  identifier, DNT/GPC support and cross-tab withdrawal. No pre-consent event replay.
- No npm-package changes or telemetry. Umami still receives network metadata such
  as IP/user agent; do not claim “no personal data processing”. See its
  [privacy notice](https://umami.is/privacy) and the site's public notice.

## Performance and verification

The small first-party loader is deferred. Only after consent is the third-party
script loaded asynchronously; clicks do not wait for analytics or retry/queue.
Errors and performance collection are off. Blocked/offline analytics does not
break links or copying. There is a nonzero bandwidth/CPU cost after consent;
no promise of literally zero performance impact or complete visitor counts.

Run `npm run test:unit`, `npm run typecheck`, `npm run build`, and
`git diff --check`. Focused privacy tests cover payload minimization, all events,
copy failure, absent/expired consent, DNT/GPC, host/path guards, withdrawal,
cross-tab revocation, cache restoration and unavailable analytics.
