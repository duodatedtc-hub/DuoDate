---
name: Story & media playback patterns (DuoDate mobile)
description: Conventions for the user's own 24h "story", ephemeral filtering, and reusing MediaView for video story segments.
---

# "Your Story" vs community feed

- The home header camera (top of `app/(tabs)/index.tsx`) posts DIRECTLY to the user's own ephemeral story, NOT the community feed. The composer row (lower on the screen) is what posts to the feed.
- **Why:** product decision — header camera = personal story; feed has its own composer. Keep these two capture paths distinct.

# Ephemeral 24h story state

- Stories live 24h. `STORY_TTL_MS` is exported from `AppContext`. Filter expired segments BOTH on AsyncStorage load AND inside the add function (and re-persist the pruned list on load if it shrank).
- Store newest-first (like `userPosts`); a media viewer plays oldest→newest by reversing.
- Use a functional state updater (`setMyStory(prev => ...)`) and persist from `prev` inside it, so rapid successive captures don't drop segments via stale closure.

# Reusing MediaView for full-screen video stories

- `MediaView` defaults to `loop=true`, `controls=true` (feed tiles). For a story viewer pass `loop={false}`, `controls={false}`, `paused={pausedState}`, and `onEnd={advanceFn}`.
- **Why:** without `loop={false}`+`onEnd`, video story segments loop forever and never auto-advance; without a `paused` prop wired to the player, long-press-to-pause silently does nothing for video.
- `StoryViewer.tsx` is couple-profile slide-based (intro/interests/about) — it is NOT media-based and is not reusable for media stories. `MyStoryViewer.tsx` is the media one.

## Pinned "Your Story" + horizontal stories (feed header, index.tsx)
**Why:** user wanted the Your Story post button to stay put ("hover") while the live stories scroll horizontally.
- Pattern: wrap the stories area in `storiesRow` (flexDirection:row). Put the pinned "Your Story" TouchableOpacity as a fixed left sibling, then a horizontal `ScrollView` (couples' StoryRings) as the second sibling.
- **Gotcha:** the horizontal ScrollView in a row MUST have `style={{ flex:1 }}` (storiesScroll) or it sizes to content and horizontal scrolling breaks on some devices.
- Feed media aspectRatio is **1.1** (Instagram-like), set in both `postMedia` and `userPostMedia`. (Earlier square 1.0 was reverted.)

## react-native-web Alert is a no-op (web-critical actions)
- On the Replit WEB preview, `Alert.alert` from react-native does NOTHING (RNW defines `static alert() {}`). Any button whose ONLY behavior is an Alert (action sheets, confirmations, "thank you" toasts) silently dead-ends on web.
- **Why:** camera buttons used to show an Alert action sheet, and the flag/report button was Alert-only — both appeared "broken" on web.
- **How to apply:** never gate a web-critical action behind `Alert.alert`. Use `utils/dialog.ts` (`confirmDialog`/`notify`) which branch to `window.confirm`/`window.alert` on web and `Alert.alert` on native — these are the standard replacements (unmatch/reset/premium etc. now use them). For capture, branch to `pickMedia()` on web; the report flow is a `<Modal>`.
- `Share.share` (RN Share) REJECTS on web when the browser lacks Web Share API → a bare `.catch(() => {})` silently dead-ends. Always fall back to `notify(...)` (or clipboard) in the catch so the action is user-visible on web.
- Expo SDK 54: pass `mediaTypes: ["images","videos"]` to ImagePicker (the old `ImagePicker.MediaTypeOptions.All` is deprecated).

## Feed placeholder media: bundled images + videos (index.tsx, feedData.ts, imageAssets.ts)
- Mock feed posts (`FEED_POSTS`) carry `mediaUrl` (a string key) + `mediaKind: "image" | "video"`. Bundled assets are resolved by key, NOT `{uri}`: `mediaImage()` → require'd jpgs in `assets/images/`; `mediaVideo()` → require'd mp4s in `assets/videos/` (returns a `number`).
- Feed videos render via a local `FeedVideoTile` (expo-video `useVideoPlayer`/`VideoView`, muted, looping, `nativeControls={false}`, `contentFit="cover"`), NOT `MediaView` — because `MediaView` takes a `uri: string` and feed placeholders are require()'d module numbers.
- **Why/gotcha:** multiple looping videos in a FlatList all autoplay at once = CPU/battery drain. Gate playback with FlatList `onViewableItemsChanged` + `viewabilityConfig` (kept in `useRef` so the callback identity is stable, else FlatList throws "Changing onViewableItemsChanged on the fly is not supported"). Track viewable keys (key = `kind + ":" + post.id`) and pass `active` down so each `FeedVideoTile` plays only while on screen.
- Feed media sizing is Instagram 4:5 portrait (`aspectRatio: 4/5`) on both `postMedia` and `userPostMedia`. (History: 1.1 → 16/9 → 1 → 4/5.)
- Videos are AI-generated 9:16 clips (media-generation `generateVideoAsync`) copied from `attached_assets/generated_videos/` into `assets/videos/clip_N.mp4`.

## Couple navigation convention (name/avatar taps)
- Product rule: tapping ANY couple's name or avatar navigates to `/couple/[id]` — including the live-story header identity. The user's OWN posts/profile are exempt.
- When a story/media viewer header opens the profile, FIRST stop the auto-advance timer and mark viewed/close, THEN navigate — otherwise the timer keeps running behind the pushed route. StoryViewer self-imports `useRouter` (no nav prop threaded through).
- `matches` (AppContext) is a `string[]` of couple ids; the profile "Vibes" stat == `matches.length`. Resolve ids against `MOCK_COUPLES` to render the "Vibed with" list (profile.tsx), each row → `/couple/[id]`.

## Fullscreen media lightbox (components/MediaLightbox.tsx)
- Shared `<MediaLightbox media={{source, kind}} onClose>` Modal: image via `Image` (contentFit contain), video via expo-video `useVideoPlayer`/`VideoView` nativeControls. Wired into feed media taps (index.tsx), profile grid/cover taps (profile.tsx), and couple detail gallery + hero cover (couple/[id].tsx).
- **Source typing gotcha:** `source` is typed `ImageSourcePropType` (covers both require()'d numbers AND `{uri}` strings, which feed/profile mix). For the video branch, `useVideoPlayer(source as never)` — expo-video's VideoSource and ImageSourcePropType don't overlap cleanly, so the `as never` cast is intentional.

## Profile cover photo (profile.tsx, AppContext.tsx)
- `coverPhoto?: string` on `MyProfile`. "Edit cover" button → `pickMedia` → `updateProfile({coverPhoto})`. Cover img uses `profile.coverPhoto ? {uri} : mediaImage("venue_1")` fallback; tap opens the lightbox.

## Profile placeholders (profile.tsx)
- Own avatar falls back to a bundled `coupleImage("couple_1")` when `profile.profilePhoto` is unset (was initials gradient).
- Media grid: when `photos` is empty, render placeholder tiles from bundled venue/couple images; build a `gridItems` array carrying a `real` flag. Real uploads use `{uri}` source + are long-pressable to remove; placeholders use require() sources and disable onLongPress.

## Deleting the user's own media (everywhere it appears)
- Three surfaces hold user-owned media, each with its own remover in AppContext: profile grid → `removePhoto` (long-press), feed posts → `removeUserPost(id)` (trash btn in UserPostCard header), story segments → `removeStorySegment(id)` (trash btn in MyStoryViewer header). All use functional-updater + filter + AsyncStorage persist.
- **Deleting inside a playing story viewer is timing-sensitive:** `Alert.alert` is async on native, so you MUST pause the viewer (`stopTimer()` + `setPaused(true)`) BEFORE opening the confirm dialog, resume only in the dialog's `onConfirm`/`onCancel`. Capture `deletedId` and `remaining = ordered.length-1` at tap time (not inside the callback) to avoid stale-closure / auto-advance bugs. After confirm: close if `remaining<=0`, else clamp `idx` to `remaining-1`.
- For this, `utils/dialog.ts` `confirmDialog` now takes an optional `onCancel` (wired to Alert's Cancel button `onPress` and the web `window.confirm` false branch) — use it whenever a cancel needs to undo pre-dialog state changes like pausing.

## @-mention of matched couples in feed composer (index.tsx, AppContext)
- Feed-post captions support tagging MATCHED couples only (candidate source = `MOCK_COUPLES` filtered by `matches[]` ids). Mention is feed-destination only.
- `UserPost.mentions?: PostMention[] {id,name}` (AppContext); `addUserPost` stores it (omit when empty).
- Detection uses a CONTROLLED `TextInput` `selection={captionSel}` + `onSelectionChange`; active token found via `/(?:^|\s)@([^\s@]*)$/` on `caption.slice(0, captionSel.start)`. **Why controlled selection:** after programmatic insert you must set the caret yourself or it jumps to end.
- **Composer-reset invariant:** every path that reopens/clears the composer (publishPost, cancelPost, AND startCapture/startPick media-replace) MUST reset `draftMentions` + `captionSel` together with `draftCaption`. Missing this on Retake/Library left already-tagged couples un-selectable (suggestions exclude already-picked ids).
- Prune mentions at publish with boundary-aware regex `(?:^|\s)@Name(?=$|\s)`, not `includes`, to avoid partial-name false positives. Render highlights via `renderCaptionWithMentions` (escaped-regex alternation, longest name first) → purple `mentionTag` Text → `onMentionPress(id)` → `/couple/[id]`.

## Profile-upload captions (AppContext, profile.tsx, MediaLightbox, index.tsx composer)
- Profile photos are `photos: string[]`; captions are stored SEPARATELY in `photoCaptions: Record<uri,string>` (own AsyncStorage key) rather than restructuring `photos` — keeps `removePhoto(uri)`/grid/`isVideoUri` untouched. `addPhoto(uri, caption?)` stores trimmed caption; `removePhoto` also deletes its caption entry.
- Composer caption `TextInput` shows for BOTH feed AND profile destinations; the @-mention box stays feed-only (gated by `mentionActive`). `MediaLightbox` `LightboxMedia.caption?` renders a bottom overlay; profile grid passes `photoCaptions[uri]` through.

## Post comments — visibility rules differ by card type (index.tsx, PostComments.tsx)
- Comments are keyed by `postId` in `postComments: Record<postId, PostComment[]>` (AppContext) so any post id works. The feed's `commentsPost` state is a NEUTRAL `{ id; title }` shape (NOT a `FeedPost`) so both card types can open the same `PostComments` modal; `title` becomes the modal's `coupleNames` label.
- **Product rule:** matched couples' FEED posts gate the comment button behind `isMatch` (FeedPostCard), but the user's OWN uploaded posts (UserPostCard) are ALWAYS comment-enabled (title = `myName`). "All uploaded posts" = own uploads + matched couples' posts.

## Composer bottom-sheet must scale so Cancel/Publish stay reachable (index.tsx)
- **Why:** a tall 4:5 full-width preview pushed Cancel/Publish off-screen → users literally could not exit the modal.
- Pattern: `KeyboardAvoidingView` (behavior `padding` iOS / `height` Android) wraps the sheet; `modalSheet maxHeight: "92%"`; grab-handle+header (with Cancel) PINNED at top; preview/selector/caption/actions live in an inner `ScrollView` (`flexGrow:0, flexShrink:1` so it yields space — RN default flexShrink is 0); Publish button PINNED below the ScrollView. Preview shrunk from `aspectRatio:4/5` to fixed `height:220`.
- Keep swipe-down-to-dismiss panHandlers on the pinned grab zone only (not the scroll body) to avoid gesture conflict.

# Fit-to-scale media (MediaView scale)

To display uploaded media without letterboxing/cropping, render through `MediaView` with `scale contentFit="contain"` and give the style a placeholder `aspectRatio` (3/4) + `width:"100%"` — `scale` overrides the ratio from the image's natural dimensions (clamped 0.8..1.91) on load. Containers must NOT set a fixed height. **Constraint:** `scale` only works for images; `VideoTile` has no intrinsic-dimension measurement, so video stays at the placeholder aspectRatio with `contain` (whole frame, possible bars). Logos use react-native `Image` `resizeMode="contain"` so non-square uploads aren't cropped. Mirrors the main feed (app/(tabs)/index.tsx) pattern.
