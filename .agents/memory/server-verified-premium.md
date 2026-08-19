---
name: Server-verified Premium (RevenueCat)
description: Premium entitlement architecture — server verification, fail-closed rule, and RevenueCat connector gotchas
---

# Server-verified Premium

Premium is never decided by a device flag. The server verifies two sources: an active RevenueCat `premium` entitlement (customer `app_user_id` = our accountId, so the app must `Purchases.logIn(accountId)` after auth) and the Founder claim window.

**Why:** server-enforced paid gates (e.g. unmatched messaging) can't trust the client; entitlement checks fail CLOSED on API errors and treat 404 as not-premium.

**How to apply:**
- Any new premium gate must check server-side via `hasServerPremium`; the app's `isPremium` hydrates from the status endpoint and FAILS CLOSED under real auth (no AsyncStorage-cached premium, preview toggle hidden and ignored when signed in with a server account; local overrides apply only to demo sessions).
- Entitlement checks are cached briefly for hot paths, but the status endpoint must bypass the cache — a cached negative right after purchase locks a paying user out. An unavailable RevenueCat result is not a verified inactive entitlement: return a retriable error, never a false downgrade.
- After a purchase or restore, await the server status refresh before telling the member Premium is unlocked; a completed store checkout alone is not the authorization decision.
- Never hardcode prices in the paywall — derive from RevenueCat offerings; test-store purchases need an explicit confirmation modal.
- Gotcha: RevenueCat REST via the Replit connector only forwards request bodies through `createProxyFetch`, not a plain proxy call.
