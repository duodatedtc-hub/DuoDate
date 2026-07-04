---
name: Two separate "community" features
description: There are two independent community features that must never share names or storage keys
---

The app has TWO distinct, unrelated "community" features. They are easy to confuse and collide:

1. **App-wide couples community** — `data/communityData.ts`, `app/community/*`. Context exposes `communityQuestions`, `askQuestion`, `replyToQuestion`, `toggleQuestionLike`, `toggleFollowQuestion`, `toggleSaveQuestion`, `reportQuestion`. Storage key `STORAGE_KEYS.COMMUNITY`. Its `CommunityQuestion` shape has `replies`, `likes`, `likedByMe`, `followedByMe`, `savedByMe`, categories.

2. **Business Hub peer Q&A** ("Ask the Community") — `data/businessData.ts`, `app/business/community.tsx`. Context exposes `businessCommunityQuestions`, `askBusinessCommunityQuestion`, `answerBusinessCommunityQuestion`, `businessCommunityUpvotes`, `toggleBusinessCommunityUpvote`. Storage keys `BIZ_COMMUNITY_QUESTIONS` / `BIZ_COMMUNITY_UPVOTES`. Types `BizCommunityQuestion`/`BizCommunityAnswer`/`BizCommunityTopic`; embedded `answers[]` + `upvotes`, no likes/follows.

**Why:** Building #2 by copying the generic names (`CommunityQuestion`, `communityQuestions`, `askCommunityQuestion`, `MOCK_COMMUNITY_QUESTIONS`, storage value `@duodate:communityQuestions`) silently duplicated #1 — duplicate imports/state/context keys, and a shadowed type made #1's untouched handlers fail to typecheck. Two AsyncStorage keys with the SAME string value would also cross-write at runtime.

**How to apply:** Anything for the Business Hub board must keep the `Biz`/`business`/`BIZ_` prefix. Before adding any "community" symbol, grep both `communityData.ts` and `businessData.ts` for the bare name first. Never let two STORAGE_KEYS entries resolve to the same string.
