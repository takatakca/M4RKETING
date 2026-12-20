# Competitive gap review — M4RKETING (2026-12-06)

**Status:** direct-source review completed; no competitor account accessed, no subscription started, no outreach performed.
**Competitor reviewed:** Clover Customer Engagement Plus (Clover's native customer-engagement / Promos product).
**Primary source:** https://www.clover.com/pos-systems/customer-engagement/customer-engagement-plus-plan (retrieved 2026-12-06).

## Verified competitor capabilities

Clover's official page describes Customer Engagement Plus at **US$99/month** and states that Promos supports:
- Offers and promotions sent by email, social channels and the Clover app.
- Scheduling promotions for now or a future date.
- Targeting specific customer groups.
- Win-back campaigns for customers who have become inactive.
- Unlimited promotions under the Plus plan.

The same page lists loyalty enhancements including birthday bonuses and welcome bonuses.

These are claims from Clover's US product page. Do not assume the price, availability, channels, or exact plan terms are identical for Canadian merchants; verify the Canadian portal before making a pricing comparison.

## M4RKETING compared with the verified page

| Capability | Clover Customer Engagement Plus | M4RKETING source currently in GitHub |
|---|---|---|
| Customer groups | Targeted customer groups | New / regular / lapsing / lost segments from 180 days of Clover orders |
| Win-back | Explicit inactive-customer win-back promos | Lapsing/lost segments exist; no live win-back delivery path |
| Scheduled promos | Schedule now or later | No campaign scheduler |
| Outbound channels | Email, social, Clover app | No campaign sender; approved audience CSV only |
| Human approval | Not specified on the reviewed page | Version-bound preview and human approval |
| Consent control | Not specified in the reviewed page text | Export re-reads current Clover marketing consent and fails closed |
| Discount linkage | Promotions | Merchant-owned Clover discounts prefixed "M4 · " |

## Useful product additions — ordered and bounded

1. **Campaign calendar and scheduling.** Add a merchant-local scheduledAt and timezone, campaign state transitions, idempotency, pause/cancel controls, and a visible queue. A scheduled campaign must remain unsendable until its current version has a human approval and a per-campaign dispatch authorization.
2. **Lifecycle trigger rules.** Add explicit first-purchase, inactivity/win-back, and birthday rule definitions. Evaluate from verified Clover events/customer data; deduplicate by merchant + customer + rule + time window. Triggering creates a draft/preview, never an automatic outbound message.
3. **Channel adapter boundary.** Keep channel delivery behind a provider interface. Do not invent Clover email/social/SMS send APIs. Enable a channel only after a supported provider, credentials, consent semantics, opt-out handling, delivery receipts, and owner authorization are verified.
4. **Performance attribution.** Record campaign/offer identifiers against subsequent Clover orders where the source data supports it. Report sent/delivered/clicked only when a provider returns those events; never infer those metrics from CSV export or discount redemption alone.
5. **Restaurant pop-up / flash-offer surface.** The 2026-10-31 project note proposes a merchant-controlled pop-up with a real Clover discount and countdown. Treat it as a separate ON2GO/Food Hub integration: signed, short-lived offer tokens, inventory/availability checks, explicit end time, and a clear customer-facing offer. Do not inject pop-ups into another merchant's website without that merchant's authorization.

## Decision

The highest-value gap is **scheduled, consent-safe lifecycle campaigns**. It directly closes the competitor's strongest verified marketing gap while preserving M4RKETING's differentiator: merchant-owned discounts, immutable approval of the exact content/version, and current-consent checks.

No outbound channel is authorized by this review. No campaign was sent, no Clover data was written, and no provider integration was activated.

— Taktak · 2026-12-06
