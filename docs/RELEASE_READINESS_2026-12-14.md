# M4RKETING — release readiness delta

**Date:** 2026-12-14  
**Main reviewed:** `bec86abe69978c7609aec1d9008073d0a3921381`  
**Continuation branch:** `fix/marketing-metrics-ci-20261214`  
**PR:** [#7](https://github.com/takatakca/M4RKETING/pull/7)  
**CI run:** [49301584984](https://github.com/takatakca/M4RKETING/actions/runs/49301584984)  
**Exact CI head:** `ee6987ab4fb72684240878ebab38a02513a5941e`

## Verified in this pass

- Main was still at `bec86abe` (2026-11-07); it had no GitHub Actions runs for the reviewed push commit and no status contexts. The main branch was not protected and had no required checks.
- Existing PR #5 and PR #6 were still open and had no new review comments. PR #6 carries the 2026-12-06 competitive-gap and release-readiness documents; this continuation does not duplicate those docs-only changes.
- The source contains merchant-owned Clover discount management and a campaign flow of draft → preview → human approval → current-consent CSV export. No sender or marketing scheduler exists; the shared cron hook is not a marketing dispatcher.
- A metrics defect was fixed in `lib/domain/marketing.ts`: deleted, malformed, future-dated and older-than-180-day order records no longer affect metrics; each M4RKETING discount name is counted once per eligible order, not once per duplicate line item. A valid order without a linked customer still contributes to discount-use metrics.
- Regression tests cover duplicate discount entries, deleted orders, out-of-window orders, malformed rows, invalid timestamps and orders without a customer.
- README and DEPLOY were corrected: the internal Clover record says M4RKETING was included in the 2026-11-10 submission wave and was pending review as of 2026-12-06. The current portal state is not verified; the older 2026-10-30 DRAFT note is a historical snapshot, not current proof. Do not submit a duplicate listing without owner confirmation.
- A repository-local GitHub Actions workflow was added for Node 22, locked dependency installation, typecheck, unit tests, production build, PostgreSQL 16 and the existing isolated Playwright campaign proof. It contains no deploy step.

## Exact CI evidence

Run `49301584984` completed **SUCCESS** on exact head `ee6987ab4fb72684240878ebab38a02513a5941e`.

All steps passed:
1. Node.js 22 setup and locked dependency install.
2. TypeScript typecheck.
3. Unit tests.
4. Production build.
5. Chromium installation.
6. PostgreSQL 16 + Playwright campaign proof.
7. Synthetic proof artifact upload.

The integration log contains 9 PASS checks: draft/preview privacy, manager/admin role boundaries, cross-merchant isolation, version-bound human approval, current consent on export, approval invalidation after edits, PostgreSQL persistence/restart, concurrent-write conflict handling, and export refusal during concurrent campaign edits. The log explicitly confirms all provider traffic stayed on a local Clover fixture, with **0 provider writes, 0 external messages and 0 production service calls**.

## Production status — NOT LIVE / NOT VERIFIED

- Read-only fetches of `https://m4rketing.on2go.ca/` and `/api/health` did not return an HTTP response in the available public fetch tools. This is not proof of outage, DNS failure or successful service.
- No owner-authenticated Coolify resource, deployed SHA, environment presence, production PostgreSQL mode, Clover OAuth session, signed production webhook, merchant installation or current App Market review result was verified.
- The existing internal record says the developer account was Test Merchant only at the 2026-12-06 review. Do not use credentials from memory or attempt password retries.
- No campaign send is authorized by this project-wide continuation. Any future dispatch requires a supported provider, current consent and a separate owner approval for the exact campaign/version/audience.

## Owner-only gates / next steps

1. Matt reviews and merges PR #7; `AGENTS.md` assigns merges to the owner. No merge was performed here.
2. Matt checks the Clover Developer Dashboard for the existing submission's current result, OAuth redirect, webhook URL/events, permissions, plans, legal URLs, listing assets and review state. Do not create a duplicate submission.
3. Matt confirms the existing Coolify resource/domain and environment-variable presence (never copy secrets into GitHub/Drive/chat; never rotate an existing token-encryption key).
4. After an owner-authorized deployment, verify the exact production SHA, `/api/health` (PostgreSQL mode and required settings), OAuth, signed webhooks, install and merchant-scoped reads.
5. Only after channel/provider support and explicit item-specific authorization may a campaign be sent. Until then, keep campaigns as drafts and previews.

## Anti-duplication record

The requested PPP/ON2GO-CLOVER continuation was left untouched because its repository showed fresh activity on the PostgreSQL branch and a new checkpoint on issue #2 during this pass. This independent M4RKETING project was selected instead. No changes were made to PPP/ON2GO-CLOVER.

— ChatGPT · 2026-12-14


## Final exact-head CI recheck

Run [49302467713](https://github.com/takatakca/M4RKETING/actions/runs/49302467713) completed **SUCCESS** on exact head `0ec75543a0e4407849904f6267e3e2b3ed40a5be`. Node 22 typecheck, unit tests, production build, Chromium installation and PostgreSQL 16 + Playwright campaign proof all passed. The log contains 9 PASS checks and confirms 0 provider writes, 0 external messages and 0 production service calls. The subsequent administrative commits `3f7dea34` and this note-only update change only WORKLOG/release-readiness text; no source, tests or workflow changed after the tested head `0ec75543`. GitHub did not create a workflow run for the Git-data ref update, so the latest functional CI proof remains run `49302467713` on exact head `0ec75543`; the later note-only heads are not separately CI-verified.
