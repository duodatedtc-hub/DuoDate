---
name: Invite milestone prompt
description: How the "Invite your friends" popup fires at milestones without retroactively nagging existing users
---

# Invite-friends milestone prompt

Milestone-gated popup (onboarding, first post, profile-completion 25/50/75/100%) that shows at most once per milestone, persisted to AsyncStorage. Lives in AppContext (state + triggers + effects) with a nav-root modal component gated to `(tabs)`.

## Baseline-ready race (the non-obvious part)
Two effects run in the SAME commit when the profile first loads: a baseline seeder and a threshold watcher. If the threshold effect is gated only on a ref that the baseline effect flips true synchronously, it runs BEFORE the async seed finishes → fires against an empty "already shown" set → existing users get retroactive popups.

**Fix:** gate the threshold effect on a dedicated `ready` STATE flag set only in the baseline effect's `finally` (after the async AsyncStorage load/seed resolves). A ref alone can't re-trigger the dependent effect. The new-onboarding path sets `ready = true` synchronously in `setupProfile` (alongside claiming the baseline ref and triggering the onboarding milestone) so a brand-new user's thresholds still work.

**Why:** effect execution order + async seeding means "baseline claimed" ≠ "baseline populated". Only the resolved state flag guarantees the ref reflects prior progress.

## Other gotchas
- Seed `first_post` by reading `USER_POSTS` straight from AsyncStorage inside the baseline effect, not from the `userPosts` state — the state may not have hydrated yet when the profile arrives, so an existing poster would otherwise get a retroactive first-post popup.
- Stacked threshold crossings (e.g. 20%→80% in one edit) intentionally show ONE popup: the first trigger sets visible, the rest mark shown silently since content is identical.
- New user's onboarding popup appears AFTER `router.replace("/(tabs)")` because the modal is segment-gated to `(tabs)`; `inviteVisible` stays true across the nav so it surfaces once tabs mount.
