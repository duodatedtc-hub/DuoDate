---
name: Audience restrictions
description: Directional owner-to-viewer privacy rules for posts, stories, and profiles
---
Audience restrictions are outbound rules: an owner selects a viewer and hides the owner's posts, stories, profile, or all three. Real-account rules are server-authoritative; mock/demo IDs remain local-only.

**Why:** The user explicitly distinguished “prevent this person seeing me” from inbound hiding, reporting, and blocking. Local-only state is not privacy because another device/account can still fetch the content.

**How to apply:**
- Post restrictions cover list and direct post reads plus comments and reactions.
- Story restrictions cover every active-story query.
- Profile restrictions cover discovery/match exposure and discovery interactions such as likes, passes, follows, and vibes.
- Compose with blocks without changing directionality: the owner can still see the selected viewer unless another rule prevents it.
- Replacement writes for multiple scopes must be serialized or versioned so an older response cannot remove a newer privacy choice.
- Real-account UI must wait for server confirmation and surface failures; never claim a privacy change succeeded after a failed request.