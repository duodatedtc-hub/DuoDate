---
name: Profile section tabs
description: Own-profile Instagram-style swipeable Profile|Posts sections below a fixed header region
---
Both own profile ((tabs)/profile) AND visitor profile (couple/[id], incl. /couple/me self-preview) have IG-style sections: everything from the "Who viewed your profile" row upward is fixed; below it a Profile|Posts tab bar with a swipeable content region.

**Why:** user asked for IG-like swiping between sections with the top area locked.

**How to apply:**
- Swipe = PanResponder on an UNPADDED Animated.View wrapper that only claims dominant-horizontal drags (|dx|>24 && |dx|>1.5|dy|); release ±40 switches tab. Don't use a paged horizontal ScrollView — differing page heights inside the vertical ScrollView cause blank space.
- Smooth transition: translateX follows finger (rubber-band /4 toward missing side); finishSwipe slides out → swap tab → spring in. Guard with an animating ref that RESETS on `!finished`; read width from a Dimensions-change ref (pan callbacks are created once); useNativeDriver off on web.
- Profile tab holds badges + action buttons + bodyTop cards; Posts tab holds grid header actions + media grid. Grid must stay full-width/unpadded (see profile-layout-order.md).
- Footer (premium banner, sign out, version) stays below both tabs, always visible.
