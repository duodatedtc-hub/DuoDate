---
name: Global app prompts (nav-root modals)
description: Where app-wide modal prompts live and how periodic/cooldown nudges are gated
---

# Global prompts mount at the nav root

App-wide modals (UpgradePrompt, BadgeDetailModal, ProfileReminder) are rendered
in `app/_layout.tsx` inside `RootLayoutNav`'s returned fragment, as siblings of
the `<Stack>` — never inside a single screen.

**Why:** they must be able to appear over any in-app screen and survive tab
switches. Mounting them per-screen would unmount/re-trigger them on navigation.

**How to apply (periodic / nudge prompts):**
- Gate visibility to the main app only: `useSegments()` and check
  `segments[0] === "(tabs)"`. Do NOT show over `(auth)` or `onboarding`.
- Persist a "last shown" timestamp in AsyncStorage and enforce a cooldown
  (ProfileReminder: key `@duodate:profileReminderLastShown`, 24h cooldown) so the
  prompt doesn't nag across restarts. Snooze (write timestamp) on BOTH dismiss
  and CTA.
- Schedule with an initial delay (let the app settle) + a recurring interval, and
  always clean up timers in the effect cleanup. Because an AsyncStorage read is
  async, re-check the route via a ref right before `setVisible(true)` to avoid a
  cross-route pop.
- Completeness/"missing fields" logic must be account-type aware (business vs
  duo/couple/friends/group have different required fields) and must never surface
  private fields (email/password/registrationNumber).

## Nav-root prompts are invisible above native Modals
The root-mounted UpgradePrompt (and any root modal) CANNOT present above a
full-screen RN `<Modal>` (MediaEditor, post composer) — calling `promptUpgrade()`
from inside one silently shows nothing and taps look dead.
**Why:** iOS presents one native modal at a time; a sibling root Modal renders behind.
**How to apply:** components rendered inside a Modal must render their own nested
UpgradePrompt (local state) inside that Modal; onUpgrade closes prompt + host modal
then routes to /premium. Reset the local prompt state on the host modal's open/close.
