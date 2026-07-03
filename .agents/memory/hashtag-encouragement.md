---
name: Hashtag encouragement on uploads
description: Convention for nudging users to add #hashtags across all upload/create composers
---

# Hashtag encouragement convention

All content upload/create composers should gently encourage `#hashtags` in their
caption/description placeholders (e.g. "… add a few #hashtags"). The main feed
composer in `app/(tabs)/index.tsx` goes further: a helper hint line under the
caption input (state-aware via a `captionHasHashtag` regex) plus inline
highlighting of `#hashtag` tokens in rendered captions.

**Why:** discoverability — hashtags help more duos find uploads; keeping the nudge
consistent across surfaces avoids drift where only some composers prompt for them.

**How to apply:** when adding a NEW post/upload/create composer (feed, story,
profile, challenges, recommendations, business feed/deals/marketplace, community
questions), add the `#hashtags` nudge to its description placeholder. Pure chat /
comment / search inputs are intentionally excluded (they are not uploads).
`renderCaptionWithMentions` in index.tsx highlights BOTH `@mentions` and
`#hashtags` (brand purple `#4C29B3` for hashtags); if you touch its regex split,
keep the empty-string filter so mention+hashtag tokenizing stays correct.
