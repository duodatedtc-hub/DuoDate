---
name: Post history & comment history stores
description: How activity-area history (posts, liked/saved, comments) is stored and rendered
---

## Comment history stores
- Two AsyncStorage-backed CommentRef arrays in AppContext: `myComments` (every comment I author) and `likedComments` (comments I hearted). CommentRef carries a source discriminant `feed | recommendation | business` plus targetId/targetTitle snapshot.
- `recordMyComment` is called from ALL three comment-creation paths (addPostComment, commentOnRecommendation, addBusinessComment). If you add a new comment surface, wire it there too or history silently misses it.
- `toggleCommentLike(ref)` / `isCommentLiked(id)` are snapshot-based (store the whole comment, not a pointer) because comments live in three different structures and are not globally addressable.
- **Why snapshots:** feed/business/recommendation comments have no shared store or stable cross-surface id space, so history must copy the content at record time.

## Grid rendering (Activity + Post History)
- Liked/Saved grids resolve feed post media with `mediaImage(mediaUrl) ?? coupleImage(mediaUrl) ?? coupleImage(couplePhotoUrl)` — NOT the couple avatar. Using couplePhotoUrl alone was a review-caught bug (grids must show the actual liked/saved post, not the author photo).
- Video items: never feed a video key to <Image>; branch on `mediaKind==="video"` → show fallback tile + play badge.
- Post History own-uploads resolvers by category: Profile=`photos` string URIs → {uri}; Feed=userPosts media {uri} (doc-dir persisted); Recommendations(mine=author.id "me")=`recommendImage(uri) ?? {uri}`; Business(mine=businessId "me")=`isImageUri(uri)` gate before {uri}, else emoji tile.
