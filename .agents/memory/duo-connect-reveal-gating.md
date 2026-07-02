---
name: Duo Connect reveal gating
description: The canonical "who must answer before an answer reveals" rule for the private Duo Connect Q&A feature, and why it must be shared across screens.
---

Duo Connect (private, account-members-only Q&A/games; frontend-only AsyncStorage) reveals answers only after a canonical *responder set* has all answered. There are two instance kinds keyed in `duoConnect.answers`:

- Daily questions: `instanceId = daily-<periodIndex>` (48h rotation). Responder set = **all current members** (`[name1, name2, ...groupMembers]` trimmed/filtered).
- Sent questions: `instanceId = the sent question's own id`. Responder set = `sentQuestionResponders(sent, members)` in `data/duoConnectData.ts`: a direct send needs **both** `fromMember` and `toMember`; an `everyone` send needs all members. Filtered to current members so a removed member can't block a reveal forever.

**Why:** an early version gated direct sends on only the recipient and blocked the sender from answering, so the two answers never revealed "together" and history/stats disagreed with the send screen. Reveal gating, history completion, and the "completed" stat count all read the *same* helper now.

**How to apply:** never inline a bespoke `members.every(...)` reveal check for a sent question — route it through `sentQuestionResponders`. Daily questions still use plain `members.every`. If you add a new surface that shows Duo Connect completion, reuse the helper or the gating will drift again.
