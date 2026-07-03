---
name: Profile design unity
description: Public couple profile must mirror the own-profile screen's design (minus owner controls)
---

# Profile design unity

The public "other profile" screen (`app/couple/[id].tsx`, shown when tapping a duo) must use the
SAME visual design as the user's own profile (`app/(tabs)/profile.tsx`). They share the same
structure and style tokens: white container, top bar with `iconBtn`, identity row (single round
avatar via `avatarRing`/`avatarInner` + name/meta), 4-col stats row, centered follow row, action
row (`primaryBtn`/`secondaryBtn`/`iconActionBtn`), Instagram-style media grid, and `card` body
sections (`cardIconGrad` headers, `chip`, `matchGrid`, `badgeGrid`).

**Why:** User wants every profile across the app to look identical for a consistent feel. The old
couple screen had a divergent gradient-hero design; it was rejected.

**How to apply:**
- The two files keep separate StyleSheets but the style names/values are intentionally duplicated.
  If you change a shared visual token in `profile.tsx`, mirror it in `couple/[id].tsx`.
- Public profile OMITS owner-only controls: settings card, edit/share buttons, avatar camera edit,
  add-media, travel toggle, connection preferences, premium banner, business hub.
- Public profile KEEPS public actions: Connect/Pass/Send Vibe (or Message/Vibe when matched,
  Liked·Waiting when liked), follow button, report/block/unmatch, vibe sheet, badge modal, lightbox.
- Public stats map couple data: Posts (gallery count), Interests, Looking For, Match% (compatScore).

## Business-account header title
For `accountType === "business"`, the header title is `business.name` (fallback to
accountName/duoName, then memberNames). The individual owners' names (name1 & name2 →
`memberNames`) still render beneath via `showMemberNames` because they differ from the
business-name title. **Why:** upgrading a duo→business must keep the couple's names
visible on the profile, not hide them behind the business identity. **How to apply:**
this `accountTitle` logic is duplicated in both `profile.tsx` and `couple/[id].tsx` —
keep them in lockstep. Upgrade (`submitBusinessVerify`) never touches name1/name2.
