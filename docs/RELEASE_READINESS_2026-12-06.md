# M4RKETING — release readiness and owner gates

**Review date:** 2026-12-06
**Reviewed main:** bec86abe69978c7609aec1d9008073d0a3921381
**Review branch:** audit/m4rketing-live-restart-20261205
**Clover production App ID:** EQRZ028619JRW
**Rule:** this is an evidence ledger, not a claim of production completion.

## Evidence reconciled

- GitHub main is bec86abe; no open PRs, no open issues, and no GitHub Actions workflow runs were returned by the repository endpoints during this review.
- Main contains the campaign draft → preview → human approval → current-consent CSV export flow and merchant-owned Clover discount management.
- GitHub's historical release notes record 93 tests, TypeScript and production build passing for the 2026-11-07 release. These are historical results, not a fresh production acceptance.
- The 2026-11-13 Drive Clover review note states that all ten listed Clover applications, including M4RKETING, were submitted on 2026-11-10 and were pending review at the time of that note.
- The 2026-12-06 Drive daily record still lists those same ten submission emails and reports no new Clover Account Verified notice. It explicitly says the developer account is Test Merchant only and that the production portal was not checked because owner authentication is required.
- An older 2026-10-30 M4RKETING portal note says DRAFT and records the then-configured plan IDs and permissions. That is superseded as a status snapshot by the later 2026-11-10 submission evidence; it does not prove current approval or publication.
- Direct web access to https://m4rketing.on2go.ca and /api/health could not be retrieved during this review. This is not proof of an HTTP failure; it means production health is unverified.

## Code capabilities verified from source

- Customer segments derived from Clover orders in the last 180 days.
- M4RKETING-owned Clover discounts; other discounts are excluded from management.
- Campaign drafts, version-bound preview and human approval.
- Approval invalidation after edits and optimistic concurrency protection.
- CSV export re-reads current Clover customer consent and includes only marketingAllowed === true.
- No campaign sender or scheduler is present in the current campaign model/routes.
- The cron route currently flushes the suite outbox, retries directory announcements, purges old audit records, and calls the app hook. It does not dispatch marketing campaigns.

## Owner-only gates — do not attempt to bypass

1. Confirm current Clover production Developer Dashboard state for app EQRZ028619JRW: approval/review result, App Type, Site URL, OAuth redirect, webhook URL/events, permissions, pricing plans, legal URLs, media and listing state.
2. Provide the owner-authenticated production Clover portal session / complete required authenticator step. The available developer account is documented as Test Merchant only; the merchant account password is not available and the Drive note explicitly says not to retry it.
3. Confirm production hosting resource/domain and provide owner-authorized Coolify access if the app is not already deployed. Do not create another paid resource or rotate existing keys.
4. Supply/confirm production environment variable presence in Coolify (never paste values into GitHub/chat): Clover app/client credentials, webhook auth, APP_BASE_URL, PostgreSQL DATABASE_URL, TOKEN_ENCRYPTION_KEY, SESSION_SECRET, ADMIN_TOKEN, and any optional Food Hub secret. Never replace an existing token-encryption key.
5. Owner must authorize each actual campaign send separately. No outbound email/SMS/social message is authorized by this project-wide finalization instruction.

## Non-owner work that can continue safely

- Source audit, documentation, security review and local automated QA.
- Implement scheduler/trigger infrastructure only with fail-closed approval and no dispatch side effect until the owner explicitly authorizes a particular send and a real supported channel is verified.
- Prepare accurate Clover listing copy and review assets; do not change a submitted listing without Clover/owner authorization.
- Verify production health, OAuth and webhooks only after a legitimate owner-authorized production endpoint/session is available.

## Exit criteria for “100% complete”

All source requirements must be implemented; code checks green; production health reports PostgreSQL mode and no missing required settings; live Clover OAuth and signed webhooks work for an authorized merchant; actual App Market review state is approved/published; listing and plans match the approved package; a merchant can install and use the app; no secrets or protected merchant records are exposed; and every external campaign send has the required item-specific approval.

Until those are evidenced, report **code foundations complete; production publication/acceptance blocked or unverified**, not 100% LIVE.

— Taktak · 2026-12-06
