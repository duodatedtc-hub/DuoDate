import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import {
  attestFounderEligibility,
  checkUniqueness,
  claimFounder,
  createBlock,
  createFollow,
  createLike,
  createPass,
  createPost,
  createPostComment,
  createReport,
  createStory,
  deleteAccount as deleteAccountApi,
  getAccountMembers,
  deleteBlock,
  deleteFollow,
  deletePost as deletePostApi,
  getAccountPosts,
  getAudienceRestrictions,
  deleteStory as deleteStoryApi,
  getFeed,
  getFounderStatus,
  getPremiumStatus,
  getConversations,
  getChatMessages,
  sendChatMessage,
  sendSecondPersonInvitation,
  markConversationRead as markConversationReadApi,
  getActivity,
  markActivityRead as markActivityReadApi,
  type ChatMessage as ApiChatMessage,
  type ActivityEvent as ApiActivityEvent,
  getInteractions,
  getMatches,
  getMe,
  getPostComments,
  getBlocks,
  getPostFeed,
  getStories,
  getVibes,
  putProfile,
  putAudienceRestrictions,
  removeVibe as removeVibeApi,
  sendVibe as sendVibeApi,
  setAuthTokenGetter,
  setPostReaction,
  type Post as ApiPost,
  type Story as ApiStory,
  type Profile as ApiProfile,
  type ProfileInput,
  type AccountMembersResponse,
} from "@workspace/api-client-react";
import type { FeedPost } from "@/data/feedData";
import { isLocalUri, uploadMediaToServer } from "@/utils/serverMedia";
import { shouldRestoreMatchingForFreeAccount } from "@/utils/matchingAccess";
import { ageFromDob, dobToIsoDate } from "@/utils/age";
import { formatProfileNames } from "@/utils/profileNames";
import { ITINERARY_STORAGE_PREFIX } from "@/utils/itineraryStorage";
import {
  isValidCalendarTime,
  isValidIsoCalendarDate,
} from "@/utils/calendarDateTime";
import {
  INITIAL_CONVERSATIONS,
  INITIAL_MATCHES,
  MOCK_COUPLES,
  MessageItem,
  type Couple,
  type SharedContentPreview,
} from "@/data/mockData";
export type { SharedContentPreview };

/** Input for creating a paid promotion campaign (Featured Placements). */
export interface CreateCampaignInput {
  contentType: PromotedContentType;
  contentId: string;
  contentTitle: string;
  contentSubtitle?: string;
  contentImageUri?: string;
  route?: string;
  websiteUrl?: string;
  objective: CampaignObjective;
  durationDays: number;
  budget: number;
  targetLocation: string;
  targetAudiences: TargetAudience[];
  ageMin: number;
  ageMax: number;
  interests: string[];
  payment: { last4: string };
}
import {
  moderateCampaignContent,
  type Campaign,
  type CampaignObjective,
  type PromotedContentType,
  type TargetAudience,
} from "@/data/promotionData";
import { hashPassword, passwordFingerprint, verifyPassword, type StoredCredential } from "@/utils/auth";
import type { ShareContentType } from "@/utils/externalShare";
import { useAuth } from "@/context/AuthContext";
import { identifyRevenueCatUser } from "@/lib/revenuecat";
import type { BusinessLink } from "@/constants/businessLinks";
import { MOCK_BOOKINGS, type Booking } from "@/data/bookingData";
import {
  INITIAL_CIRCLE_ROOMS,
  INITIAL_CIRCLE_MESSAGES,
  SUGGESTED_CIRCLE_ROOMS,
  type CircleRoom,
  type CircleType,
  type CircleVisibility,
  type CircleMessage,
} from "@/data/circleData";
import type { SentVibe, ReceivedVibe } from "@/data/vibeData";
import { USER_FOLLOWER_IDS } from "@/data/followData";
import type { DuoQuestionType } from "@/data/duoConnectData";
import {
  computeEarnedBadges,
  getBadge,
  type ActivitySnapshot,
  type BadgeDef,
} from "@/data/badgeData";
import {
  MOCK_BUSINESS_POSTS,
  MOCK_COLLABS,
  MOCK_BIZ_COMMUNITY_QUESTIONS,
  MOCK_DEALS,
  type BusinessComment,
  type BusinessDeal,
  type BusinessPollOption,
  type BusinessPost,
  type BusinessPostType,
  type BusinessProductShowcase,
  type CollabOpportunity,
  type CollabType,
  type BizCommunityAnswer,
  type BizCommunityQuestion,
  type BizCommunityTopic,
} from "@/data/businessData";
import {
  SEED_BUCKET_ITEMS,
  SEED_PASSPORT_ENTRIES,
  stampFor,
  type BucketCategory,
  type BucketListItem,
  type BucketMedia,
  type PassportEntry,
  type PassportSource,
  type Visibility,
} from "@/data/bucketData";
import {
  MOCK_COMMUNITY_QUESTIONS,
  type CommunityAuthor,
  type CommunityCategory,
  type CommunityQuestion,
  type CommunityReply,
} from "@/data/communityData";
import {
  getWeeklyChallenge,
  seedChallengeCompletions,
  type ChallengeAuthor,
  type ChallengeComment,
  type ChallengeCompletion,
  type WeeklyChallenge,
} from "@/data/challengeData";
import {
  SEED_NEARBY_ACTIVITY,
  type NearbyActivity,
  type NearbyComment,
  type NearbyVisibility,
} from "@/data/nearbyData";
import {
  SEED_WEEKEND_AVAILABILITY,
  SEED_WEEKEND_FREE_RECEIVED,
  currentWeekendOf,
  isWeekendActive,
  type AvailabilityVisibility,
  type TimeSlot,
  type WeekendActivity,
  type WeekendAvailability,
  type WeekendDay,
  type WeekendFreeSent,
  type WeekendFreeSignal,
} from "@/data/weekendData";
import {
  SEED_RECOMMENDATIONS,
  type PriceRange,
  type RecommendCategory,
  type RecommendComment,
  type RecommendTags,
  type Recommendation,
  type SuitableFor,
} from "@/data/recommendData";

export type AccountType = "couple" | "friends" | "group" | "business";
export type CircleCategory = "social" | "business" | "activity";

export interface Circles {
  social: string[];
  business: string[];
  activity: string[];
}

export interface PostMention {
  id: string;
  name: string;
}

export interface PostMediaItem {
  uri: string;
  kind: "image" | "video";
  /** Intrinsic pixel width — captured at upload so every surface can auto-fit. */
  width?: number;
  /** Intrinsic pixel height — captured at upload so every surface can auto-fit. */
  height?: number;
  /** Playback window start (seconds) — set when the user trimmed a video. */
  trimStart?: number;
  /** Playback window end (seconds) — set when the user trimmed a video. */
  trimEnd?: number;
  /** Video playback speed (0.5 = slow-mo, 2 = fast). Undefined = normal. */
  speed?: number;
  /** Play the video without its original audio. */
  muted?: boolean;
  /** Cover/thumbnail frame time (seconds) chosen for a video. */
  coverTime?: number;
  /** Accessibility description (alt text for images, caption note for videos). */
  altText?: string;
}

/**
 * A profile gallery item stored with its intrinsic dimensions so every surface
 * can auto-fit instantly (see utils/mediaFit.ts). Legacy galleries persisted
 * plain uri strings — {@link normalizeGalleryPhoto} upgrades those on hydration.
 */
export interface GalleryPhoto {
  uri: string;
  kind: "image" | "video";
  /** Intrinsic pixel width — captured at upload so every surface can auto-fit. */
  width?: number;
  /** Intrinsic pixel height — captured at upload so every surface can auto-fit. */
  height?: number;
}

/** Input for adding a gallery photo; kind is inferred from the uri when omitted. */
export interface GalleryPhotoInput {
  uri: string;
  kind?: "image" | "video";
  width?: number;
  height?: number;
}

/** Best-effort video detection for legacy uri-only gallery entries. */
function looksLikeVideoUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return /\.(mp4|mov|m4v|webm|avi|mkv)(\?|$)/.test(lower) || lower.includes("video");
}

/** Upgrade a persisted gallery entry (legacy string or record) to a GalleryPhoto. */
export function normalizeGalleryPhoto(entry: string | GalleryPhoto): GalleryPhoto {
  if (typeof entry === "string") {
    return { uri: entry, kind: looksLikeVideoUri(entry) ? "video" : "image" };
  }
  return { ...entry, kind: entry.kind ?? (looksLikeVideoUri(entry.uri) ? "video" : "image") };
}

/** A saved editing preset (Creator Studio): filter + adjustment values. */
export interface EditorPreset {
  id: string;
  name: string;
  filter: string;
  adjust: Record<string, number>;
}

/** Persisted composer draft so an unfinished post can be resumed later. */
export interface ComposerDraft {
  media: PostMediaItem[];
  caption: string;
  location?: string;
  savedAt: string;
}

export interface UserPost {
  id: string;
  caption: string;
  /** First media item; retained for backward compatibility with legacy posts. */
  media: PostMediaItem;
  /** Full ordered media list. Falls back to [media] for legacy single-item posts. */
  mediaItems?: PostMediaItem[];
  mentions?: PostMention[];
  /** Optional place/area tag shown on the post. */
  location?: string;
  timestamp: string;
}

/** A private activity created inside DuoDate's personal calendar. */
export interface CalendarEvent {
  id: string;
  title: string;
  /** Local calendar date in YYYY-MM-DD format. */
  date: string;
  /** Optional local time in HH:mm format. */
  time?: string;
  location?: string;
  notes?: string;
  source: "personal";
  createdAt: string;
  updatedAt: string;
}

export type CalendarEventInput = Pick<CalendarEvent, "title" | "date" | "time" | "location" | "notes">;

/** Budget tier for a Travel & Holidays post (legacy — optional info only). */
export type TravelBudgetTier = "budget" | "mid" | "luxury";

/** A holiday/travel post in the Travel & Holidays discovery section. */
export interface TravelPost {
  id: string;
  /** Ordered media list (photos/videos). First item is the grid thumbnail. */
  media: PostMediaItem[];
  destination: string;
  /** Where they stayed — searchable like destination. */
  hotel?: string;
  activities: string[];
  /** Optional legacy tier; new uploads use the free-text priceNote instead. */
  budgetTier?: TravelBudgetTier;
  /** Free-text price/budget note, e.g. "£850pp for 5 nights". */
  priceNote?: string;
  /** Food & restaurant recommendations. */
  food?: string;
  description?: string;
  tips?: string;
  /** Uploading account snapshot; accountId links the post back to its profile. */
  author?: {
    accountId: string;
    name: string;
    photo?: string;
  };
  /** Seed/display totals. The viewer adds this device's persisted interactions. */
  social?: {
    likes: number;
    comments: number;
    saves: number;
    shares: number;
  };
  timestamp: string;
}

/** A photo/video uploaded directly to Memory Lane (scrapbook-only). */
export interface MemoryEntry {
  id: string;
  uri: string;
  kind: "image" | "video";
  width?: number;
  height?: number;
  caption?: string;
  trimStart?: number;
  trimEnd?: number;
  timestamp: string;
}

export interface StoryCard {
  quote: string;
  author: string;
  venue?: string;
  colors: [string, string];
}

export interface StorySegment {
  id: string;
  /** Media-backed segment. Omitted for branded text cards. */
  media?: { uri: string; kind: "image" | "video"; width?: number; height?: number };
  /** Branded quote card, used when reposting a post that has no media. */
  card?: StoryCard;
  caption?: string;
  timestamp: string;
}

/** Stories are "live" for 24h, like a typical social story. */
export const STORY_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Free-tier access limits. Premium unlocks everything (treated as Infinity).
 * These are display/usage caps only — they do not change pricing or payments.
 */
export const FREE_LIMITS = {
  swipesPerDay: 25,
  likesPerDay: 10,
  revealsPerDay: 1,
  vibesPerDay: 1,
  storiesPerDay: 3,
  postsPerWeek: 5,
  photos: 10,
  circles: 3,
} as const;

export interface Usage {
  day: string;   // toDateString() the daily counters belong to
  week: string;  // ISO week key the weekly counters belong to
  swipes: number;
  likes: number;
  reveals: number;
  vibes: number;
  stories: number;
  posts: number;
  revealedIds: string[];
}

export interface Remaining {
  swipes: number;
  likes: number;
  reveals: number;
  vibes: number;
  stories: number;
  posts: number;
  photos: number;
}

/** ISO-8601 week key (e.g. "2026-W25") so weekly caps reset on Mondays. */
function weekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const week =
    1 +
    Math.round(
      ((date.getTime() - firstThursday.getTime()) / 86400000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7,
    );
  return `${date.getUTCFullYear()}-W${week}`;
}

function freshUsage(): Usage {
  return {
    day: new Date().toDateString(),
    week: weekKey(),
    swipes: 0,
    likes: 0,
    reveals: 0,
    vibes: 0,
    stories: 0,
    posts: 0,
    revealedIds: [],
  };
}

/** Reset daily counters when the day rolls over, weekly counters when the week does. */
function rollUsage(u: Usage): Usage {
  const today = new Date().toDateString();
  const wk = weekKey();
  let next = u;
  if (u.day !== today) {
    next = { ...next, day: today, swipes: 0, likes: 0, reveals: 0, vibes: 0, stories: 0, revealedIds: [] };
  }
  if (next.week !== wk) {
    next = { ...next, week: wk, posts: 0 };
  }
  return next;
}

export interface PostComment {
  id: string;
  postId: string;
  author: string;
  text: string;
  timestamp: string;
}

/** A snapshot of a comment for history surfaces (my comments & liked comments). */
export interface CommentRef {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  source: "feed" | "recommendation" | "business" | "travel";
  targetId: string;
  targetTitle: string;
  /** When this snapshot was recorded (added to a history list). */
  savedAt: string;
}

/** Seed a few inbound vibes so the "who interacted with you" surface has content. */
function seedReceivedVibes(): ReceivedVibe[] {
  const now = Date.now();
  const h = 60 * 60 * 1000;
  return [
    { id: "rv1", fromCoupleId: "c3", vibeId: "spark", timestamp: new Date(now - 2 * h).toISOString() },
    { id: "rv2", fromCoupleId: "c6", vibeId: "coffee", timestamp: new Date(now - 20 * h).toISOString() },
    { id: "rv3", fromCoupleId: "c2", vibeId: "wine", timestamp: new Date(now - 44 * h).toISOString() },
  ];
}

/**
 * Simulated inbound profile views — the "who viewed your profile" surface.
 * Free users see the count; premium reveals who.
 */
export interface ProfileView {
  id: string;
  coupleId: string;
  timestamp: string;
}

function seedProfileViews(): ProfileView[] {
  const now = Date.now();
  const h = 60 * 60 * 1000;
  return [
    { id: "pv1", coupleId: "c1", timestamp: new Date(now - 1 * h).toISOString() },
    { id: "pv2", coupleId: "c4", timestamp: new Date(now - 5 * h).toISOString() },
    { id: "pv3", coupleId: "c7", timestamp: new Date(now - 9 * h).toISOString() },
    { id: "pv4", coupleId: "c5", timestamp: new Date(now - 26 * h).toISOString() },
    { id: "pv5", coupleId: "c8", timestamp: new Date(now - 50 * h).toISOString() },
  ];
}

const STORAGE_KEYS = {
  PROFILE:       "@duodate:profile",
  BOOST:         "@duodate:boostUntil",
  LIKED:         "@duodate:liked",
  PASSED:        "@duodate:passed",
  MATCHES:       "@duodate:matches",
  CONVERSATIONS: "@duodate:conversations",
  HOUSE_CHAT:    "@duodate:houseChat",
  DUO_CONNECT:   "@duodate:duoConnect",
  STREAK:        "@duodate:streak",
  LAST_OPEN:     "@duodate:lastOpen",
  CIRCLES:       "@duodate:circles",
  BOOKINGS:      "@duodate:bookings",
  PHOTOS:        "@duodate:photos",
  MEMORIES:      "@duodate:memories",
  PHOTO_CAPTIONS:"@duodate:photoCaptions",
  PHOTO_TRIMS: "@duodate:photoTrims",
  CIRCLE_ROOMS:  "@duodate:circleRooms",
  CIRCLE_MSGS:   "@duodate:circleMessages",
  USER_POSTS:    "@duodate:userPosts",
  TRAVEL_POSTS:  "@duodate:travelPosts",
  SUGGESTED:     "@duodate:suggestedCircles",
  MY_STORY:      "@duodate:myStory",
  POST_COMMENTS: "@duodate:postComments",
  POST_LIKES:    "@duodate:postLikes",
  POST_SAVES:    "@duodate:postSaves",
  LIKED_COMMENTS:"@duodate:likedComments",
  MY_COMMENTS:   "@duodate:myComments",
  POST_SHARES:   "@duodate:postShares",
  SHARE_STATS:   "@duodate:shareStats",
  INVITE_MILESTONES: "@duodate:inviteMilestones",
  CREDENTIALS:   "@duodate:credentials",
  PASSWORD_FPS:  "@duodate:passwordFingerprints",
  USAGE:         "@duodate:usage",
  FOLLOWING:     "@duodate:following",
  SENT_VIBES:    "@duodate:sentVibes",
  RECEIVED_VIBES:"@duodate:receivedVibes",
  EARNED_BADGES: "@duodate:earnedBadges",
  BLOCKED:       "@duodate:blocked",
  HIDDEN_FROM:   "@duodate:hiddenFrom",
  AUDIENCE_RESTRICTIONS: "@duodate:audienceRestrictions",
  REMOVED_FOLLOWERS: "@duodate:removedFollowers",
  FLAGGED:       "@duodate:flaggedProfiles",
  BUSINESS_POSTS:"@duodate:businessPosts",
  BUSINESS_LIKES:"@duodate:businessLikes",
  BUSINESS_SAVES:"@duodate:businessSaves",
  BUSINESS_CONNECTIONS: "@duodate:businessConnections",
  BUSINESS_COMMENTS: "@duodate:businessComments",
  BUSINESS_COLLABS: "@duodate:businessCollabs",
  BUSINESS_COLLAB_INTERESTS: "@duodate:businessCollabInterests",
  BUSINESS_DEALS: "@duodate:businessDeals",
  BUSINESS_DEAL_CLAIMS: "@duodate:businessDealClaims",
  BUSINESS_SWIPES: "@duodate:businessSwipes",
  BUSINESS_MATCHES: "@duodate:businessMatches",
  BUSINESS_POLL_VOTES: "@duodate:businessPollVotes",
  BIZ_COMMUNITY_QUESTIONS: "@duodate:bizCommunityQuestions",
  BIZ_COMMUNITY_UPVOTES: "@duodate:bizCommunityUpvotes",
  PREMIUM:       "@duodate:premium",
  PREMIUM_UNTIL: "@duodate:premiumUntil",
  FOUNDER:       "@duodate:founder",
  TERMS:         "@duodate:termsAccepted",
  BUCKET_LIST:   "@duodate:bucketList",
  PASSPORT:      "@duodate:passport",
  COMMUNITY:     "@duodate:communityQuestions",
  CHALLENGE_COMPLETIONS: "@duodate:challengeCompletions",
  CHALLENGE_JOINED: "@duodate:challengeJoined",
  CALENDAR_EVENTS: "@duodate:calendarEvents",
  NEARBY:        "@duodate:nearbyActivity",
  NEARBY_VISIBILITY: "@duodate:nearbyVisibility",
  MATCHING_ENABLED: "@duodate:matchingEnabled",
  PROFILE_VIEW_HISTORY: "@duodate:profileViewHistoryEnabled",
  WEEKEND:       "@duodate:weekendAvailability",
  MY_WEEKEND:    "@duodate:myWeekendAvailability",
  WEEKEND_FREE_RECEIVED: "@duodate:weekendFreeReceived",
  WEEKEND_FREE_SENT:     "@duodate:weekendFreeSent",
  RECOMMENDATIONS: "@duodate:recommendations",
  COMPOSER_DRAFT: "@duodate:composerDraft",
  EDITOR_PRESETS: "@duodate:editorPresets",
  CAMPAIGNS:     "@duodate:promoCampaigns",
};

/**
 * Founder Badge Programme — the first {@link FOUNDER_CAP} verified accounts earn
 * the permanent "Founding Duo" badge plus a complimentary Premium window.
 * Under real authentication, the API's founder-claims table is authoritative.
 */
const FOUNDER_CAP = 500;

/** AsyncStorage key recording which signed-in user owns this device's local data. */
const OWNER_KEY = "@duodate:owner";

// Profile writes to the server must arrive in the order they were made
// locally, or a slow earlier request can overwrite a newer profile (e.g. a
// background media upload racing a fresh edit). Chain them through one queue.
let putProfileChain: Promise<unknown> = Promise.resolve();
function queuedPutProfile(input: ProfileInput): Promise<unknown> {
  const next = putProfileChain.then(() => putProfile(input));
  // Keep the chain alive even when a request fails.
  putProfileChain = next.catch(() => {});
  return next;
}
const FOUNDER_PREMIUM_MONTHS = 12;

type FounderState = {
  count: number;
  claimed: boolean;
  qualifiedAt: string | null;
  // Whether the one-time celebration screen has already been shown/dismissed.
  celebrated: boolean;
};

/** Local unique id — the app never uses the uuid package (breaks in Expo). */
function nextLocalId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 5);
}

export interface TravelMode {
  active: boolean;
  country?: string;
  city?: string;
  startDate?: string;
  endDate?: string;
}

export interface BusinessProfile {
  name: string;
  description: string;
  industry: string;
  location?: string;
  website?: string;
  links?: BusinessLink[];
  registrationNumber?: string;
  logo?: string;
  verified: boolean;
  /** Business contact email (separate from login emails). */
  email?: string;
  /** Business phone number. */
  phone?: string;
  /** Whether visitors can see the business email. */
  showEmail?: boolean;
  /** Whether visitors can see the business phone. */
  showPhone?: boolean;
}

export type CreatorStatus = "none" | "approved";

export interface CreatorProfile {
  status: CreatorStatus;
  /** Selected content category ids (see data/creatorData CREATOR_CATEGORIES). */
  categories: string[];
  /** Short description of the content the duo intends to create. */
  description: string;
  /** Optional existing social / website links. */
  links?: BusinessLink[];
  /** ISO timestamp of when creator mode was switched on. */
  joinedAt?: string;
}

export interface CreatorApplyInput {
  categories: string[];
  description: string;
  links?: BusinessLink[];
}

export type HideScope = "story" | "post" | "feed" | "discover" | "profile";
export type AudienceRestrictionScope = "post" | "story" | "profile";

export interface HiddenFrom {
  story: string[];
  post: string[];
  feed: string[];
  /** Restricted from your Discover deck. */
  discover: string[];
  /** Entire profile restricted — hidden from you everywhere. */
  profile: string[];
}

const EMPTY_HIDDEN: HiddenFrom = { story: [], post: [], feed: [], discover: [], profile: [] };

export interface AudienceRestrictions {
  post: string[];
  story: string[];
  profile: string[];
}

const EMPTY_AUDIENCE_RESTRICTIONS: AudienceRestrictions = {
  post: [],
  story: [],
  profile: [],
};

export interface FlagReport {
  id: string;
  coupleId: string;
  reason: string;
  description?: string;
  timestamp: string;
}

export interface MyProfile {
  name1: string;
  name2: string;
  email1?: string;
  email2?: string;
  dob1?: string;
  dob2?: string;
  /** Server-safe ages used on profiles when private DOBs are unavailable. */
  age1?: number;
  age2?: number;
  accountName?: string;
  groupMembers?: string[];
  /** Emails of group members 3–5, reserved server-side with the profile. */
  groupEmails?: string[];
  about?: string;
  careers?: string[];
  dateBudget?: string;
  showDateBudget?: boolean;
  relationshipStatus?: string;
  togetherSince?: string;
  kids?: string;
  faith?: string;
  duoAnswers?: string[];
  profilePhoto?: string;
  coverPhoto?: string;
  // Up to 2 cover photos for the two circles of the live story icon that
  // other users see. [left, right]. Frontend-only, persisted locally.
  storyCovers?: string[];
  interests: string[];
  vibe: string;
  matchTypes: string[];
  matchingInterests?: string[];
  location?: string;
  travel?: TravelMode;
  business?: BusinessProfile;
  creator?: CreatorProfile;
  coupleLevel: number;
  accountType: AccountType;
  availability: string[];
}

export interface ShareStats {
  total: number;
  byType: Partial<Record<ShareContentType, number>>;
}

/**
 * Moments that trigger the "Invite your friends" prompt. Each fires at most once
 * per account (tracked in AsyncStorage): after onboarding, after the first post,
 * and when profile completion crosses 25 / 50 / 75 / 100%.
 */
export type InviteMilestone =
  | "onboarding"
  | "first_post"
  | "c25"
  | "c50"
  | "c75"
  | "c100";

/**
 * Profile completion as a 0-100 percentage. Account-type aware: business
 * accounts are scored on their business fields instead of a personal photo.
 * Kept in sync with the sections ProfileReminder nudges users to fill in.
 */
export function computeProfileCompletion(p: MyProfile): number {
  const isBusiness = p.accountType === "business";
  const slots: boolean[] = [
    !!p.about?.trim(),
    p.interests.length > 0,
    !!p.vibe?.trim(),
    p.matchTypes.length > 0,
    !!p.location?.trim(),
    p.availability.length > 0,
  ];
  if (isBusiness) {
    slots.push(
      !!p.business?.industry?.trim(),
      !!p.business?.description?.trim(),
      !!p.business?.logo,
    );
  } else {
    slots.push(!!p.profilePhoto);
  }
  const filled = slots.filter(Boolean).length;
  return Math.round((filled / slots.length) * 100);
}

export interface HouseMessage {
  id: string;
  text: string;
  senderName: string;
  timestamp: string;
  /** Shared DuoDate content rendered as an interactive preview. */
  shared?: SharedContentPreview;
  /** Emoji reactions on this message. */
  reactions?: string[];
}

// ── Duo Connect: private, members-only Q&A + challenges ──
export interface DuoAnswerMedia {
  uri: string;
  kind: "image" | "video";
}

export interface DuoAnswer {
  member: string;
  type: DuoQuestionType;
  text?: string;
  choice?: string;
  emojis?: string;
  media?: DuoAnswerMedia;
  at: string;
}

export interface DuoReaction {
  member: string;
  emoji: string;
}

export interface DuoComment {
  id: string;
  member: string;
  text: string;
  at: string;
}

export interface SentDuoQuestion {
  id: string;
  fromMember: string;
  toMember: string; // a member name, or "everyone"
  questionId?: string; // references the question bank
  customPrompt?: string; // free-text prompt when not from the bank
  type: DuoQuestionType;
  category: string;
  createdAt: string;
}

export interface DuoConnectState {
  anchor: number; // rotation anchor for the shared 48h question
  challengeAnchor: number; // rotation anchor for the weekly challenge
  answers: Record<string, DuoAnswer[]>; // instanceId → answers (one per member)
  reactions: Record<string, DuoReaction[]>; // instanceId → reactions
  comments: Record<string, DuoComment[]>; // instanceId → comments
  favourites: string[]; // favourited instanceIds
  sent: SentDuoQuestion[]; // member-to-member sent questions
  completedChallenges: string[]; // completed weekly challenge instanceIds
}

export interface BusinessAnalytics {
  profileViews: number;
  postEngagement: number;
  posts: number;
  connectionRequests: number;
  connections: number;
  leads: number;
  matches: number;
  dealClaims: number;
  collabInterest: number;
}

interface AppContextType {
  profile: MyProfile | null;
  isLoading: boolean;
  liked: string[];
  passed: string[];
  matches: string[];
  couples: Couple[];
  conversations: Record<string, MessageItem[]>;
  houseMessages: HouseMessage[];
  streakDays: number;
  circles: Circles;
  bookings: Booking[];
  photos: GalleryPhoto[];
  /** Media uploaded directly to Memory Lane (scrapbook-only, not on the Posts grid). */
  memories: MemoryEntry[];
  addMemory: (entry: Omit<MemoryEntry, "id" | "timestamp">) => void;
  removeMemory: (id: string) => void;
  updateMemoryCaption: (id: string, caption: string) => void;
  photoCaptions: Record<string, string>;
  /** Per-photo video trim windows (seconds), keyed by media uri. */
  photoTrims: Record<string, { start?: number; end?: number }>;
  circleRooms: CircleRoom[];
  circleMessages: Record<string, CircleMessage[]>;
  suggestedCircles: CircleRoom[];
  userPosts: UserPost[];
  myStory: StorySegment[];
  /** Other accounts' posts pulled from the server (ids prefixed "srv:"). */
  remoteFeedPosts: FeedPost[];
  /** Other accounts' live stories from the server, keyed by accountId. */
  remoteStories: Record<string, StorySegment[]>;
  /** Merge other accounts' comments on a server post into postComments. */
  loadServerComments: (postId: string) => Promise<void>;
  /** Real chat: unread message counts per server peer. */
  serverUnread: Record<string, number>;
  /** Server-backed activity events (likes, vibes, follows, matches, messages). */
  serverActivity: ApiActivityEvent[];
  /** Pull the latest messages for a real peer (used by the open chat screen). */
  syncPeerMessages: (peerId: string) => Promise<void>;
  /** True while the realtime (WebSocket) channel is connected — fast polling can stand down. */
  realtimeConnected: boolean;
  /** Re-send a failed message (tap-to-retry). */
  retryMessage: (peerId: string, messageId: string) => void;
  /** Mark a real conversation read (read receipts + unread badge). */
  markChatRead: (peerId: string) => void;
  /** Mark all activity events read (opening the bell screen). */
  markActivityAllRead: () => void;
  postComments: Record<string, PostComment[]>;
  postLikes: string[];
  postSaves: string[];
  likedComments: CommentRef[];
  myComments: CommentRef[];
  isPremium: boolean;
  premiumUntil: string | null;
  /** Dev/demo-only: the manual preview-premium override flag (independent of founder `premiumUntil`). */
  previewPremium: boolean;
  /** Dev/demo-only: instantly flip the manual Premium override on or off to preview both states. */
  setPreviewPremium: (on: boolean) => void;
  // Founder Badge Programme
  founderCount: number;
  founderCap: number;
  founderRemaining: number;
  founderClosed: boolean;
  isFounder: boolean;
  founderQualifiedAt: string | null;
  pendingFounder: boolean;
  dismissFounderCelebration: () => void;
  termsAccepted: boolean;
  acceptTerms: () => void;
  remaining: Remaining;
  revealedIds: string[];
  revealLike: (id: string) => boolean;
  upgradePrompt: { title: string; message: string } | null;
  promptUpgrade: (opts?: { title?: string; message?: string }) => void;
  dismissUpgrade: () => void;
  upgradeToPremium: () => Promise<boolean>;
  /** Re-check server-verified Premium (call after a RevenueCat purchase). */
  refreshPremiumStatus: () => Promise<boolean>;
  isBusiness: boolean;
  /** Premium business publishing gate. Identity verification is profile.business.verified. */
  canPublishBusiness: boolean;
  // ── Featured Placements (paid promotions) ──
  /** Business Badge or approved Creator Badge accounts can run campaigns. */
  canPromote: boolean;
  campaigns: Campaign[];
  /** Runs moderation; returns the created campaign or a rejection reason. */
  createCampaign: (input: CreateCampaignInput) => { ok: boolean; campaign?: Campaign; reason?: string };
  setCampaignState: (id: string, status: "paused" | "approved" | "cancelled") => void;
  applyCreator: (input: CreatorApplyInput) => void;
  updateCreatorProfile: (partial: Partial<CreatorProfile>) => void;
  removeCreator: () => void;
  setupProfile: (data: Omit<MyProfile, "coupleLevel">) => Promise<void>;
  getSharedAccountMembers: () => Promise<AccountMembersResponse | null>;
  sendSecondPersonInvite: (name: string, email: string) => Promise<AccountMembersResponse>;
  saveCredentials: (entries: { email: string; password: string }[]) => Promise<void>;
  isEmailRegistered: (email: string) => Promise<boolean>;
  /** Server-side account-name check; null when offline (use local fallback). */
  isAccountNameTakenOnServer: (name: string) => Promise<boolean | null>;
  /** Delete the account on the server (real auth only; no-op offline). */
  deleteServerAccount: () => Promise<void>;
  isPasswordRegistered: (password: string) => Promise<boolean>;
  verifyCredentials: (email: string, password: string) => Promise<boolean>;
  updateProfile: (partial: Partial<MyProfile>) => void;
  setStoryCover: (slot: number, uri: string) => void;
  clearStoryCover: (slot: number) => void;
  likeCouple: (id: string) => Promise<boolean>;
  passCouple: (id: string) => void;
  lastSwipe: {
    id: string;
    action: "like" | "pass";
    matched: boolean;
    createdConversation: boolean;
  } | null;
  undoSwipe: () => boolean;
  sendMessage: (
    coupleId: string,
    text: string,
    extra?: { kind?: MessageItem["kind"]; meta?: MessageItem["meta"] },
  ) => void;
  sendHouseMessage: (text: string, senderName: string, shared?: SharedContentPreview) => void;
  /** Toggle an emoji reaction on a duo-to-duo chat message. */
  reactToMessage: (coupleId: string, messageId: string, emoji: string) => void;
  /** Toggle an emoji reaction on an Account Chat message. */
  reactToHouseMessage: (messageId: string, emoji: string) => void;
  /** Toggle an emoji reaction on a Circle chat message. */
  reactToCircleMessage: (circleId: string, messageId: string, emoji: string) => void;
  unmatch: (coupleId: string) => void;
  addToCircle: (coupleId: string, category: CircleCategory) => void;
  removeFromCircle: (coupleId: string, category: CircleCategory) => void;
  addBooking: (booking: Booking) => void;
  cancelBooking: (bookingId: string) => void;
  markReviewed: (bookingId: string) => void;
  addPhoto: (media: GalleryPhotoInput, caption?: string, trim?: { start?: number; end?: number }) => void;
  removePhoto: (uri: string) => void;
  updatePhotoCaption: (uri: string, caption: string) => void;
  createCircleRoom: (input: { name: string; type: CircleType; visibility: CircleVisibility }) => string;
  sendCircleMessage: (
    circleId: string,
    payload: {
      text?: string;
      media?: { uri: string; kind: "image" | "video"; width?: number; height?: number };
      shared?: SharedContentPreview;
    },
  ) => Promise<void>;
  joinCircle: (circleId: string) => void;
  leaveCircle: (circleId: string) => void;
  addUserPost: (post: { caption: string; media: PostMediaItem; mediaItems?: PostMediaItem[]; mentions?: PostMention[]; location?: string }) => void;
  // ── Travel & Holidays discovery section ──
  travelPosts: TravelPost[];
  addTravelPost: (post: Omit<TravelPost, "id" | "timestamp">) => void;
  removeTravelPost: (id: string) => void;
  // ── Composer draft (save & resume an unfinished upload) ──
  composerDraft: ComposerDraft | null;
  saveComposerDraft: (draft: Omit<ComposerDraft, "savedAt">) => void;
  clearComposerDraft: () => void;
  // ── Saved editing presets (Creator Studio) ──
  editorPresets: EditorPreset[];
  saveEditorPreset: (name: string, filter: string, adjust: Record<string, number>) => void;
  removeEditorPreset: (id: string) => void;
  removeUserPost: (id: string) => void;
  updateUserPostCaption: (id: string, caption: string) => void;
  addStorySegment: (media: { uri: string; kind: "image" | "video"; width?: number; height?: number }, caption?: string) => void;
  addStoryCard: (card: StoryCard, caption?: string) => void;
  removeStorySegment: (id: string) => void;
  addPostComment: (postId: string, text: string, targetTitle?: string, source?: CommentRef["source"]) => void;
  togglePostLike: (postId: string) => void;
  togglePostSave: (postId: string) => void;
  toggleCommentLike: (ref: CommentRef) => void;
  isCommentLiked: (id: string) => boolean;
  postShares: Record<string, number>;
  recordPostShare: (postId: string) => void;
  // External sharing analytics
  shareStats: ShareStats;
  recordExternalShare: (type: ShareContentType) => void;
  profileCompletion: number;
  inviteVisible: boolean;
  dismissInvite: () => void;
  // Follow system
  following: string[];
  isFollowing: (coupleId: string) => boolean;
  followCouple: (coupleId: string) => void;
  unfollowCouple: (coupleId: string) => void;
  followerIds: string[];
  removeFollower: (coupleId: string) => void;
  // Vibe system
  sentVibes: SentVibe[];
  receivedVibes: ReceivedVibe[];
  profileViews: ProfileView[];
  boostUntil: number | null;
  boostActive: boolean;
  activateBoost: () => void;
  sendVibe: (coupleId: string, vibeId: string) => void;
  hasVibed: (coupleId: string) => boolean;
  removeVibe: (coupleId: string) => void;
  // Travel + matching + business profile (live on MyProfile)
  setTravelMode: (travel: TravelMode) => void;
  setMatchingInterests: (interests: string[]) => void;
  updateBusinessProfile: (business: BusinessProfile) => void;
  // Business Hub
  businessPosts: BusinessPost[];
  addBusinessPost: (input: {
    type: BusinessPostType;
    title: string;
    body: string;
    image?: string;
    video?: string;
    mediaItems?: { uri: string; kind: "image" | "video"; width?: number; height?: number }[];
    onProfile?: boolean;
    product?: BusinessProductShowcase;
    poll?: BusinessPollOption[];
    offer?: { code?: string; validUntil?: string };
    collab?: { lookingFor: string; budget?: string; collabType?: string };
    swap?: { offering: string; seeking: string; terms?: string };
  }) => void;
  updateBusinessPost: (
    postId: string,
    input: {
      type: BusinessPostType;
      title: string;
      body: string;
      image?: string;
      video?: string;
      mediaItems?: { uri: string; kind: "image" | "video"; width?: number; height?: number }[];
      onProfile?: boolean;
      product?: BusinessProductShowcase;
      poll?: BusinessPollOption[];
      offer?: { code?: string; validUntil?: string };
      collab?: { lookingFor: string; budget?: string; collabType?: string };
      swap?: { offering: string; seeking: string; terms?: string };
    },
  ) => void;
  deleteBusinessPost: (postId: string) => void;
  likedBusinessPosts: string[];
  toggleBusinessLike: (postId: string) => void;
  savedBusinessPosts: string[];
  toggleBusinessSave: (postId: string) => void;
  businessConnections: Record<string, "pending" | "connected">;
  requestBusinessConnection: (businessId: string) => void;
  businessComments: Record<string, BusinessComment[]>;
  addBusinessComment: (postId: string, text: string) => void;
  voteBusinessPoll: (postId: string, optionId: string) => void;
  businessPollVotes: Record<string, string>;
  // Business Hub — Ask the Community (peer Q&A)
  businessCommunityQuestions: BizCommunityQuestion[];
  askBusinessCommunityQuestion: (input: { title: string; body: string; topic: BizCommunityTopic; shareToFeed?: boolean }) => void;
  answerBusinessCommunityQuestion: (questionId: string, text: string) => void;
  businessCommunityUpvotes: string[];
  toggleBusinessCommunityUpvote: (id: string) => void;
  // Collaboration Marketplace
  collabOpportunities: CollabOpportunity[];
  addCollabOpportunity: (input: {
    title: string;
    description: string;
    collabType: CollabType;
    industry: string;
    location: string;
    budget?: string;
  }) => void;
  collabInterests: string[];
  toggleCollabInterest: (collabId: string) => void;
  // Business Matching
  businessSwipes: Record<string, "interested" | "skip">;
  businessMatches: string[];
  swipeBusiness: (businessId: string, direction: "interested" | "skip") => boolean;
  // DuoDate Deals
  businessDeals: BusinessDeal[];
  activeDeals: BusinessDeal[];
  createBusinessDeal: (input: {
    title: string;
    description: string;
    code?: string;
    durationDays: number;
  }) => void;
  claimedDeals: string[];
  claimDeal: (dealId: string) => void;
  // Business Analytics (derived)
  businessAnalytics: BusinessAnalytics;
  // Safety
  blocked: string[];
  blockCouple: (coupleId: string) => Promise<boolean>;
  unblockCouple: (coupleId: string) => Promise<boolean>;
  reportCouple: (
    coupleId: string,
    reason?: string,
    description?: string,
  ) => Promise<{ reported: boolean; blocked: boolean }>;
  flaggedProfiles: FlagReport[];
  hiddenFrom: HiddenFrom;
  hideCoupleFrom: (coupleId: string, scope: HideScope | "all") => void;
  unhideCoupleFrom: (coupleId: string, scope: HideScope | "all") => void;
  audienceRestrictions: AudienceRestrictions;
  restrictAudience: (
    coupleId: string,
    scope: AudienceRestrictionScope | "all",
  ) => Promise<boolean>;
  unrestrictAudience: (
    coupleId: string,
    scope: AudienceRestrictionScope | "all",
  ) => Promise<boolean>;
  // Badges
  activity: ActivitySnapshot;
  earnedBadges: Record<string, string>;
  earnedBadgeIds: string[];
  pendingBadge: BadgeDef | null;
  dismissBadgePrompt: () => void;
  // Bucket List
  bucketList: BucketListItem[];
  addBucketItem: (input: {
    title: string;
    description?: string;
    category: BucketCategory;
    targetDate?: string;
    location?: string;
    visibility?: Visibility;
  }) => void;
  updateBucketItem: (
    id: string,
    patch: Partial<Pick<BucketListItem, "title" | "description" | "category" | "targetDate" | "location" | "visibility" | "notes">>,
  ) => void;
  deleteBucketItem: (id: string) => void;
  toggleBucketVisibility: (id: string) => void;
  reorderBucketItem: (id: string, direction: "up" | "down") => void;
  completeBucketItem: (id: string, opts?: { media?: BucketMedia[]; notes?: string }) => void;
  reopenBucketItem: (id: string) => void;
  // DuoDate Passport
  passport: PassportEntry[];
  addPassportEntry: (input: {
    name: string;
    category: string;
    dateCompleted?: string;
    location?: string;
    media?: BucketMedia[];
    notes?: string;
    source: PassportSource;
    sourceId?: string;
    emoji?: string;
  }) => void;
  updatePassportEntry: (id: string, patch: Partial<Pick<PassportEntry, "notes" | "hidden" | "rating">>) => void;
  togglePassportHidden: (id: string) => void;
  removePassportEntry: (id: string) => void;
  // Ask the Community
  communityQuestions: CommunityQuestion[];
  askQuestion: (input: { category: CommunityCategory; title: string; body?: string }) => void;
  replyToQuestion: (qId: string, text: string) => void;
  toggleQuestionLike: (qId: string) => void;
  toggleReplyLike: (qId: string, replyId: string) => void;
  toggleFollowQuestion: (qId: string) => void;
  toggleSaveQuestion: (qId: string) => void;
  reportQuestion: (qId: string) => void;
  // Weekly Challenges
  weeklyChallenge: WeeklyChallenge;
  challengeCompletions: ChallengeCompletion[];
  joinedChallenges: string[];
  joinChallenge: (challengeId: string) => void;
  leaveChallenge: (challengeId: string) => void;
  completeChallenge: (
    challenge: WeeklyChallenge,
    opts?: { caption?: string; media?: BucketMedia[]; shareToFeed?: boolean; shareToStory?: boolean },
  ) => void;
  toggleChallengeLike: (completionId: string) => void;
  commentOnChallenge: (completionId: string, text: string) => void;
  // DuoDate-only personal calendar
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (input: CalendarEventInput) => void;
  updateCalendarEvent: (id: string, patch: CalendarEventInput) => void;
  deleteCalendarEvent: (id: string) => void;
  // Nearby Activity
  nearbyActivity: NearbyActivity[];
  nearbyVisibility: NearbyVisibility;
  setNearbyVisibility: (v: NearbyVisibility) => void;
  matchingEnabled: boolean;
  setMatchingEnabled: (v: boolean) => void;
  /**
   * Profile View History. When OFF: the user can't see who viewed their
   * profile AND their own visits don't show in others' view lists (simulated
   * frontend-only via this same flag).
   */
  profileViewHistoryEnabled: boolean;
  setProfileViewHistoryEnabled: (v: boolean) => void;
  toggleNearbyLike: (id: string) => void;
  toggleNearbySave: (id: string) => void;
  commentOnNearby: (id: string, text: string) => void;
  // Who's Free This Weekend
  weekendAvailability: WeekendAvailability[];
  myWeekendAvailability: WeekendAvailability | null;
  setMyAvailability: (input: {
    days: WeekendDay[];
    slots: TimeSlot[];
    activities: WeekendActivity[];
    note?: string;
    visibility: AvailabilityVisibility;
  }) => void;
  clearMyAvailability: () => void;
  weekendFreeReceived: WeekendFreeSignal[];
  weekendFreeSent: Record<string, WeekendFreeSent>;
  sendWeekendFree: (actorId: string, days: WeekendDay[]) => void;
  dismissWeekendFree: (id: string) => void;
  // Local Recommendations
  recommendations: Recommendation[];
  addRecommendation: (input: {
    venueName: string;
    category: RecommendCategory;
    location: string;
    description: string;
    media?: BucketMedia[];
    priceRange?: PriceRange;
    suitableFor: SuitableFor[];
    tags?: RecommendTags;
  }) => void;
  updateRecommendation: (
    id: string,
    patch: {
      venueName: string;
      category: RecommendCategory;
      location: string;
      description: string;
      media?: BucketMedia[];
      priceRange?: PriceRange;
      suitableFor: SuitableFor[];
      tags?: RecommendTags;
    },
  ) => void;
  toggleRecommendationLike: (id: string) => void;
  toggleRecommendationSave: (id: string) => void;
  toggleRecommendationFollow: (id: string) => void;
  commentOnRecommendation: (id: string, text: string) => void;
  recommendationToBucketList: (id: string) => void;
  // Duo Connect (private, members-only Q&A + challenges)
  duoConnect: DuoConnectState;
  answerDuoConnect: (instanceId: string, answer: DuoAnswer) => void;
  reactDuoConnect: (instanceId: string, member: string, emoji: string) => void;
  commentDuoConnect: (instanceId: string, member: string, text: string) => void;
  toggleDuoFavourite: (instanceId: string) => void;
  sendDuoQuestion: (input: {
    fromMember: string;
    toMember: string;
    type: DuoQuestionType;
    category: string;
    questionId?: string;
    customPrompt?: string;
  }) => void;
  completeWeeklyChallenge: (instanceId: string) => void;
}

const EMPTY_CIRCLES: Circles = { social: [], business: [], activity: [] };

// A brand-new, empty Duo Connect state. The rotation anchors are pinned to the
// creation time and persisted so the shared question/challenge windows stay
// stable across app restarts.
function freshDuoConnect(): DuoConnectState {
  const now = Date.now();
  return {
    anchor: now,
    challengeAnchor: now,
    answers: {},
    reactions: {},
    comments: {},
    favourites: [],
    sent: [],
    completedChallenges: [],
  };
}

// ── Server ⇄ client model converters ──────────────────────────────────
// The API returns array-based Profiles; the mobile app uses tuple-based
// Couple cards and a flatter MyProfile. These keep the two in sync.
function apiToCouple(p: ApiProfile): Couple {
  return {
    id: p.id,
    names: [p.names[0] ?? "", p.names[1] ?? ""],
    ages: [p.ages[0] ?? 0, p.ages[1] ?? 0],
    location: p.location ?? "",
    distance: p.distance ?? "",
    bio: p.bio ?? "",
    interests: p.interests ?? [],
    vibe: p.vibe ?? "",
    verified: p.verified,
    foundingMember: p.foundingMember,
    coupleLevel: p.coupleLevel,
    gradientColors: [p.gradientColors[0] ?? "#4C29B3", p.gradientColors[1] ?? "#34659E"],
    matchTypes: (p.matchTypes ?? []) as Couple["matchTypes"],
    streakDays: p.streakDays,
    lat: p.lat ?? 0,
    lng: p.lng ?? 0,
    photoUrl: p.photoUrl ?? undefined,
    accountType: (p.accountType as AccountType) ?? "couple",
    careers: p.careers ?? [],
    dateBudget: p.showDateBudget ? (p.dateBudget ?? undefined) : undefined,
    relationshipStatus: p.relationshipStatus ?? undefined,
    togetherSince: p.togetherSince ?? undefined,
    kids: p.kids ?? undefined,
    faith: p.faith ?? undefined,
    duoAnswers: p.duoAnswers ?? [],
    business: p.business
      ? {
          name: p.business.name,
          industry: p.business.industry,
          description: p.business.description,
          links: (p.business.links ?? []) as BusinessLink[],
          logo: p.business.logo ?? undefined,
          email: p.business.email ?? undefined,
          phone: p.business.phone ?? undefined,
        }
      : undefined,
  };
}

/** Mock directory ids ("c1", "b2", "me") never exist server-side — skip API sync for them. */
function isMockId(id: string): boolean {
  return id === "me" || /^[cb]\d+$/.test(id);
}

function shortTimeAgo(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/** Server post ids are namespaced "srv:<id>" so feed code can tell them from mock posts. */
export const SERVER_POST_PREFIX = "srv:";

function apiToMessageItem(m: ApiChatMessage, myId: string | null): MessageItem {
  return {
    id: `${SERVER_POST_PREFIX}${m.id}`,
    text: m.text,
    senderId: myId && m.fromAccountId === myId ? "me" : m.fromAccountId,
    timestamp: m.createdAt,
    kind: (m.kind ?? undefined) as MessageItem["kind"],
    meta: (m.meta ?? undefined) as MessageItem["meta"],
    read: !!m.readAt,
  };
}

function apiToFeedPost(p: ApiPost): FeedPost {
  const media = (p.media ?? [])[0];
  return {
    id: `${SERVER_POST_PREFIX}${p.id}`,
    coupleId: p.accountId,
    coupleNames: [
      (p.authorName || "DuoDate member").split(" & ")[0],
      (p.authorName || "").split(" & ").slice(1).join(" & "),
    ],
    couplePhotoUrl: p.authorPhoto ?? undefined,
    gradientColors: ["#4C29B3", "#34659E"],
    type: "experience",
    content: p.caption ?? "",
    emoji: "✨",
    tag: p.location ?? "Community",
    mediaUrl: media?.url,
    mediaKind: media?.kind === "video" ? "video" : media ? "image" : undefined,
    mediaWidth: media?.width ?? undefined,
    mediaHeight: media?.height ?? undefined,
    likes: p.likeCount ?? 0,
    comments: p.commentCount ?? 0,
    saved: p.saveCount ?? 0,
    timeAgo: shortTimeAgo(p.createdAt),
  } as FeedPost;
}

function apiToStorySegment(s: ApiStory): StorySegment {
  return {
    id: `${SERVER_POST_PREFIX}${s.id}`,
    ...(s.mediaUrl
      ? {
          media: {
            uri: s.mediaUrl,
            kind: s.mediaKind === "video" ? "video" : "image",
            ...(s.mediaWidth ? { width: s.mediaWidth } : {}),
            ...(s.mediaHeight ? { height: s.mediaHeight } : {}),
          },
        }
      : {}),
    ...(s.card ? { card: s.card as StoryCard } : {}),
    ...(s.caption ? { caption: s.caption } : {}),
    timestamp: s.createdAt,
  };
}

function apiToMyProfile(p: ApiProfile): MyProfile {
  return {
    name1: p.names[0] ?? "",
    name2: p.names[1] ?? "",
    age1: p.ages[0] ?? undefined,
    age2: p.ages[1] ?? undefined,
    accountName: p.accountName ?? undefined,
    groupMembers: p.groupMembers ?? [],
    about: p.about ?? undefined,
    careers: p.careers ?? [],
    dateBudget: p.dateBudget ?? undefined,
    showDateBudget: p.showDateBudget ?? false,
    relationshipStatus: p.relationshipStatus ?? undefined,
    togetherSince: p.togetherSince ?? undefined,
    kids: p.kids ?? undefined,
    faith: p.faith ?? undefined,
    duoAnswers: p.duoAnswers ?? [],
    profilePhoto: p.photoUrl ?? undefined,
    coverPhoto: p.coverPhoto ?? undefined,
    interests: p.interests ?? [],
    vibe: p.vibe ?? "",
    matchTypes: p.matchTypes ?? [],
    matchingInterests: p.matchingInterests ?? [],
    location: p.location ?? undefined,
    storyCovers: p.storyCovers ?? [],
    business: p.business
      ? {
          name: p.business.name,
          description: p.business.description,
          industry: p.business.industry,
          location: p.business.location ?? undefined,
          website: p.business.website ?? undefined,
          links: (p.business.links ?? []) as BusinessLink[],
          registrationNumber: p.business.registrationNumber ?? undefined,
          email: p.business.email ?? undefined,
          phone: p.business.phone ?? undefined,
          showEmail: p.business.showEmail ?? false,
          showPhone: p.business.showPhone ?? false,
          logo: p.business.logo ?? undefined,
          verified: p.business.verified,
        }
      : undefined,
    coupleLevel: p.coupleLevel,
    accountType: p.accountType as AccountType,
    availability: p.availability ?? [],
  };
}

function myProfileToInput(data: Omit<MyProfile, "coupleLevel"> | MyProfile): ProfileInput {
  return {
    accountType: data.accountType,
    name1: data.name1,
    name2: data.name2 || undefined,
    age1: data.age1 ?? (ageFromDob(data.dob1) || undefined),
    age2: data.age2 ?? (ageFromDob(data.dob2) || undefined),
    accountName: data.accountName,
    groupMembers: data.groupMembers,
    about: data.about,
    careers: data.careers,
    dateBudget: data.dateBudget,
    showDateBudget: data.showDateBudget,
    relationshipStatus: data.relationshipStatus,
    togetherSince: data.togetherSince,
    kids: data.kids,
    faith: data.faith,
    duoAnswers: data.duoAnswers,
    vibe: data.vibe,
    interests: data.interests,
    matchTypes: data.matchTypes,
    matchingInterests: data.matchingInterests,
    availability: data.availability,
    location: data.location,
    profilePhoto: data.profilePhoto,
    coverPhoto: data.coverPhoto,
    storyCovers: data.storyCovers,
    memberEmails: [data.email1, data.email2, ...(data.groupEmails ?? [])].filter(
      (e): e is string => !!e && !!e.trim(),
    ),
    business: data.business
      ? {
          name: data.business.name,
          description: data.business.description,
          industry: data.business.industry,
          location: data.business.location,
          website: data.business.website,
          links: data.business.links,
          registrationNumber: data.business.registrationNumber,
          email: data.business.email,
          phone: data.business.phone,
          showEmail: data.business.showEmail ?? false,
          showPhone: data.business.showPhone ?? false,
          logo: data.business.logo,
        }
      : undefined,
  };
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded: authLoaded, isSignedIn, getToken, serverAuth, userId, userEmail } = useAuth();
  const [profile, setProfile] = useState<MyProfile | null>(null);
  // The app is "loading" until BOTH the local (device) load and the auth
  // resolution (incl. server hydration when signed in) have settled. Gating on
  // both avoids an onboarding-redirect race before the server profile arrives.
  const [localLoaded, setLocalLoaded] = useState(false);
  const [authResolved, setAuthResolved] = useState(false);
  const isLoading = !(localLoaded && authResolved);
  const [liked, setLiked] = useState<string[]>([]);
  const [passed, setPassed] = useState<string[]>([]);
  const [lastSwipe, setLastSwipe] = useState<{
    id: string;
    action: "like" | "pass";
    matched: boolean;
    createdConversation: boolean;
  } | null>(null);
  const [matches, setMatches] = useState<string[]>([]);
  // Discovery directory — server feed + matches, falling back to mock couples.
  const [couples, setCouples] = useState<Couple[]>(MOCK_COUPLES);
  const [conversations, setConversations] = useState<Record<string, MessageItem[]>>(
    INITIAL_CONVERSATIONS
  );
  const [houseMessages, setHouseMessages] = useState<HouseMessage[]>([]);
  const [duoConnect, setDuoConnect] = useState<DuoConnectState>(freshDuoConnect);
  const [streakDays, setStreakDays] = useState(0);
  const [circles, setCircles] = useState<Circles>(EMPTY_CIRCLES);
  const [bookings, setBookings] = useState<Booking[]>(MOCK_BOOKINGS);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [photoCaptions, setPhotoCaptions] = useState<Record<string, string>>({});
  const [photoTrims, setPhotoTrims] = useState<Record<string, { start?: number; end?: number }>>({});
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [circleRooms, setCircleRooms] = useState<CircleRoom[]>(INITIAL_CIRCLE_ROOMS);
  const [circleMessages, setCircleMessages] = useState<Record<string, CircleMessage[]>>(INITIAL_CIRCLE_MESSAGES);
  const circleMessagesRef = useRef(circleMessages);
  circleMessagesRef.current = circleMessages;
  const [suggestedCircles, setSuggestedCircles] = useState<CircleRoom[]>(SUGGESTED_CIRCLE_ROOMS);
  const [userPosts, setUserPosts] = useState<UserPost[]>([]);
  const [travelPosts, setTravelPosts] = useState<TravelPost[]>([]);
  const [myStory, setMyStory] = useState<StorySegment[]>([]);
  // Cross-account content pulled from the server (other accounts' posts/stories).
  const [remoteFeedPosts, setRemoteFeedPosts] = useState<FeedPost[]>([]);
  const [remoteStories, setRemoteStories] = useState<Record<string, StorySegment[]>>({});
  // Real chat: unread counts per peer + server-backed activity feed (bell).
  const [serverUnread, setServerUnread] = useState<Record<string, number>>({});
  const [serverActivity, setServerActivity] = useState<ApiActivityEvent[]>([]);
  // Realtime (WebSocket) channel state — when connected, fast polling stands down.
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const realtimeConnectedRef = useRef(false);
  const myAccountIdRef = useRef<string | null>(null);
  // Local id → server id maps so deletes/reactions can target the server rows.
  const serverPostIdsRef = useRef<Record<string, string>>({});
  const serverStoryIdsRef = useRef<Record<string, string>>({});
  useEffect(() => {
    (async () => {
      try {
        const [p, s] = await Promise.all([
          AsyncStorage.getItem("@duodate:serverPostIds"),
          AsyncStorage.getItem("@duodate:serverStoryIds"),
        ]);
        if (p) serverPostIdsRef.current = JSON.parse(p);
        if (s) serverStoryIdsRef.current = JSON.parse(s);
      } catch (_) {}
    })();
  }, []);
  // Local items deleted while their server create was still in flight — the
  // create callback checks this so the orphaned server row gets removed too.
  const pendingDeletedRef = useRef<Set<string>>(new Set());
  function rememberServerId(kind: "post" | "story", localId: string, serverId: string) {
    if (pendingDeletedRef.current.has(localId)) {
      // Deleted locally before the server create finished — clean up the
      // just-created server row instead of leaving ghost content live.
      (kind === "post" ? deletePostApi(serverId) : deleteStoryApi(serverId)).catch(() => {});
      pendingDeletedRef.current.delete(localId);
      return;
    }
    const ref = kind === "post" ? serverPostIdsRef : serverStoryIdsRef;
    ref.current = { ...ref.current, [localId]: serverId };
    AsyncStorage.setItem(
      kind === "post" ? "@duodate:serverPostIds" : "@duodate:serverStoryIds",
      JSON.stringify(ref.current),
    );
  }
  const [postComments, setPostComments] = useState<Record<string, PostComment[]>>({});
  const [postLikes, setPostLikes] = useState<string[]>([]);
  const [postSaves, setPostSaves] = useState<string[]>([]);
  const [likedComments, setLikedComments] = useState<CommentRef[]>([]);
  const [myComments, setMyComments] = useState<CommentRef[]>([]);
  const [postShares, setPostShares] = useState<Record<string, number>>({});
  const [shareStats, setShareStats] = useState<ShareStats>({ total: 0, byType: {} });
  const [composerDraft, setComposerDraft] = useState<ComposerDraft | null>(null);
  const [editorPresets, setEditorPresets] = useState<EditorPreset[]>([]);
  // Featured Placements — paid promotion campaigns (frontend-only sim).
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  // Load the saved composer draft + editing presets once on mount.
  useEffect(() => {
    (async () => {
      try {
        const [draftRaw, presetsRaw, campaignsRaw] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.COMPOSER_DRAFT),
          AsyncStorage.getItem(STORAGE_KEYS.EDITOR_PRESETS),
          AsyncStorage.getItem(STORAGE_KEYS.CAMPAIGNS),
        ]);
        if (draftRaw) setComposerDraft(JSON.parse(draftRaw));
        if (presetsRaw) setEditorPresets(JSON.parse(presetsRaw));
        if (campaignsRaw) {
          // Merge with any campaign created before this read resolved so a
          // fast first purchase is never clobbered by hydration.
          const loaded: Campaign[] = JSON.parse(campaignsRaw);
          setCampaigns((prev) => {
            const ids = new Set(prev.map((c) => c.id));
            return [...prev, ...loaded.filter((c) => !ids.has(c.id))];
          });
        }
      } catch {
        // Corrupt/missing entries just mean no draft/presets.
      }
    })();
  }, []);

  function saveComposerDraft(draft: Omit<ComposerDraft, "savedAt">) {
    const full: ComposerDraft = { ...draft, savedAt: new Date().toISOString() };
    setComposerDraft(full);
    AsyncStorage.setItem(STORAGE_KEYS.COMPOSER_DRAFT, JSON.stringify(full)).catch(() => {});
  }

  function clearComposerDraft() {
    setComposerDraft(null);
    AsyncStorage.removeItem(STORAGE_KEYS.COMPOSER_DRAFT).catch(() => {});
  }

  function saveEditorPreset(name: string, filter: string, adjust: Record<string, number>) {
    setEditorPresets((prev) => {
      const preset: EditorPreset = {
        id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
        name,
        filter,
        adjust,
      };
      const updated = [preset, ...prev].slice(0, 12);
      AsyncStorage.setItem(STORAGE_KEYS.EDITOR_PRESETS, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }

  function removeEditorPreset(id: string) {
    setEditorPresets((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.EDITOR_PRESETS, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }
  // Invite-friends prompt: which milestones have already fired (persisted) and
  // whether the prompt is currently on screen. The ref is a synchronous mirror
  // so multiple triggers in the same tick stay atomic and idempotent.
  const [shownInviteMilestones, setShownInviteMilestones] = useState<InviteMilestone[]>([]);
  const shownInviteRef = useRef<InviteMilestone[]>([]);
  const [inviteVisible, setInviteVisible] = useState(false);
  // Baseline guard: for existing accounts we seed already-achieved milestones on
  // first load (no retroactive popup); only crossings AFTER that point trigger.
  // `inviteBaselineRef` prevents the seed running twice; `inviteBaselineReady`
  // gates the threshold effect so it only fires ONCE the async seed/load has
  // finished (otherwise it would run against an empty ref and pop retroactively).
  const inviteBaselineRef = useRef(false);
  const [inviteBaselineReady, setInviteBaselineReady] = useState(false);
  const [usage, setUsage] = useState<Usage>(freshUsage());
  const profileCompletion = useMemo(
    () => (profile ? computeProfileCompletion(profile) : 0),
    [profile],
  );

  function persistInviteMilestones(next: InviteMilestone[]) {
    shownInviteRef.current = next;
    setShownInviteMilestones(next);
    AsyncStorage.setItem(
      STORAGE_KEYS.INVITE_MILESTONES,
      JSON.stringify(next),
    ).catch(() => {});
  }

  /** Show the invite prompt for a milestone the first time it's reached. */
  function triggerInviteMilestone(m: InviteMilestone) {
    if (shownInviteRef.current.includes(m)) return;
    persistInviteMilestones([...shownInviteRef.current, m]);
    setInviteVisible(true);
  }

  /** Record milestones as already-seen WITHOUT showing the prompt (baseline). */
  function seedInviteMilestones(ms: InviteMilestone[]) {
    const merged = Array.from(new Set([...shownInviteRef.current, ...ms]));
    persistInviteMilestones(merged);
  }

  function dismissInvite() {
    setInviteVisible(false);
  }

  // Which milestones a profile has already satisfied — used to seed the baseline
  // for existing accounts so they aren't nagged about progress made in the past.
  function achievedInviteMilestones(p: MyProfile, posts: number): InviteMilestone[] {
    const pct = computeProfileCompletion(p);
    const ms: InviteMilestone[] = ["onboarding"];
    if (posts > 0) ms.push("first_post");
    if (pct >= 25) ms.push("c25");
    if (pct >= 50) ms.push("c50");
    if (pct >= 75) ms.push("c75");
    if (pct >= 100) ms.push("c100");
    return ms;
  }

  // Restore an in-flight Boost window (ignore expired ones).
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.BOOST);
        if (raw != null) {
          const val = JSON.parse(raw);
          if (typeof val === "number" && val > Date.now()) setBoostUntil(val);
        }
      } catch {
        // Ignore unreadable storage — boost simply stays inactive.
      }
    })();
  }, []);

  // Establish the invite baseline once the profile is first available.
  useEffect(() => {
    if (inviteBaselineRef.current || !profile) return;
    inviteBaselineRef.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.INVITE_MILESTONES);
        if (raw != null) {
          const parsed: InviteMilestone[] = JSON.parse(raw);
          shownInviteRef.current = parsed;
          setShownInviteMilestones(parsed);
        } else {
          // Existing account with no record yet: mark current progress as seen
          // so we only prompt on milestones crossed from here on. Read posts
          // straight from storage so seeding doesn't race userPosts hydration.
          let postCount = userPosts.length;
          try {
            const postsRaw = await AsyncStorage.getItem(STORAGE_KEYS.USER_POSTS);
            const parsedPosts = postsRaw ? JSON.parse(postsRaw) : null;
            if (Array.isArray(parsedPosts)) postCount = parsedPosts.length;
          } catch {
            // Fall back to the in-memory count if the read fails.
          }
          seedInviteMilestones(achievedInviteMilestones(profile, postCount));
        }
      } catch {
        // If storage is unreadable, leave the baseline empty; triggers are
        // idempotent so at worst the user sees the prompt once.
      } finally {
        // Only now is it safe for the threshold effect to fire — the ref
        // reflects what the account has already achieved.
        setInviteBaselineReady(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  // Fire the invite prompt as profile completion crosses each threshold. Gated
  // on `inviteBaselineReady` so it never runs against a not-yet-seeded ref.
  useEffect(() => {
    if (!inviteBaselineReady || !profile) return;
    if (profileCompletion >= 25) triggerInviteMilestone("c25");
    if (profileCompletion >= 50) triggerInviteMilestone("c50");
    if (profileCompletion >= 75) triggerInviteMilestone("c75");
    if (profileCompletion >= 100) triggerInviteMilestone("c100");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileCompletion, inviteBaselineReady]);
  // Synchronous mirror of `usage` so back-to-back limit checks (e.g. rapid taps)
  // read the freshest counts and stay atomic — React state alone lags a tick.
  const usageRef = useRef<Usage>(usage);
  const [upgradePrompt, setUpgradePrompt] = useState<{ title: string; message: string } | null>(null);
  const [following, setFollowing] = useState<string[]>([]);
  const [sentVibes, setSentVibes] = useState<SentVibe[]>([]);
  const [receivedVibes, setReceivedVibes] = useState<ReceivedVibe[]>(seedReceivedVibes());
  const [profileViews] = useState<ProfileView[]>(seedProfileViews());
  const [boostUntil, setBoostUntil] = useState<number | null>(null);
  const [earnedBadges, setEarnedBadges] = useState<Record<string, string>>({});
  const [blocked, setBlocked] = useState<string[]>([]);
  const [hiddenFrom, setHiddenFrom] = useState<HiddenFrom>(EMPTY_HIDDEN);
  const [audienceRestrictions, setAudienceRestrictions] =
    useState<AudienceRestrictions>(EMPTY_AUDIENCE_RESTRICTIONS);
  const audienceRestrictionsRef = useRef<AudienceRestrictions>(
    EMPTY_AUDIENCE_RESTRICTIONS,
  );
  const audienceRestrictionQueuesRef = useRef(
    new Map<string, Promise<boolean>>(),
  );
  const [removedFollowers, setRemovedFollowers] = useState<string[]>([]);
  const [pendingBadge, setPendingBadge] = useState<BadgeDef | null>(null);
  const [flaggedProfiles, setFlaggedProfiles] = useState<FlagReport[]>([]);
  const [businessPosts, setBusinessPosts] = useState<BusinessPost[]>(MOCK_BUSINESS_POSTS);
  const [likedBusinessPosts, setLikedBusinessPosts] = useState<string[]>([]);
  const [savedBusinessPosts, setSavedBusinessPosts] = useState<string[]>([]);
  const [businessConnections, setBusinessConnections] = useState<Record<string, "pending" | "connected">>({});
  const [businessComments, setBusinessComments] = useState<Record<string, BusinessComment[]>>({});
  const [businessPollVotes, setBusinessPollVotes] = useState<Record<string, string>>({});
  const [businessCommunityQuestions, setBusinessCommunityQuestions] = useState<BizCommunityQuestion[]>(MOCK_BIZ_COMMUNITY_QUESTIONS);
  const [businessCommunityUpvotes, setBusinessCommunityUpvotes] = useState<string[]>([]);
  const [collabOpportunities, setCollabOpportunities] = useState<CollabOpportunity[]>(MOCK_COLLABS);
  const [collabInterests, setCollabInterests] = useState<string[]>([]);
  const [businessDeals, setBusinessDeals] = useState<BusinessDeal[]>(MOCK_DEALS);
  const [claimedDeals, setClaimedDeals] = useState<string[]>([]);
  const [businessSwipes, setBusinessSwipes] = useState<Record<string, "interested" | "skip">>({});
  const [businessMatches, setBusinessMatches] = useState<string[]>([]);
  const [bucketList, setBucketList] = useState<BucketListItem[]>(SEED_BUCKET_ITEMS);
  const [passport, setPassport] = useState<PassportEntry[]>(SEED_PASSPORT_ENTRIES);
  const [communityQuestions, setCommunityQuestions] = useState<CommunityQuestion[]>(MOCK_COMMUNITY_QUESTIONS);
  const weeklyChallenge = useMemo(() => getWeeklyChallenge(), []);
  const [challengeCompletions, setChallengeCompletions] = useState<ChallengeCompletion[]>(
    seedChallengeCompletions(weeklyChallenge.id),
  );
  const [joinedChallenges, setJoinedChallenges] = useState<string[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [nearbyActivity, setNearbyActivity] = useState<NearbyActivity[]>(SEED_NEARBY_ACTIVITY);
  // Location sharing defaults OFF — members opt in from Nearby's privacy
  // controls if they want to be visible.
  const [nearbyVisibility, setNearbyVisibilityState] = useState<NearbyVisibility>("hidden");
  // Matching is ON by default. Pausing it is a Premium-only setting.
  const [matchingEnabled, setMatchingEnabledState] = useState(true);
  const [profileViewHistoryEnabled, setProfileViewHistoryEnabledState] = useState(true);
  const [weekendAvailability, setWeekendAvailability] = useState<WeekendAvailability[]>(SEED_WEEKEND_AVAILABILITY);
  const [myWeekendAvailability, setMyWeekendAvailability] = useState<WeekendAvailability | null>(null);
  const [weekendFreeReceived, setWeekendFreeReceived] = useState<WeekendFreeSignal[]>(SEED_WEEKEND_FREE_RECEIVED);
  const [weekendFreeSent, setWeekendFreeSent] = useState<Record<string, WeekendFreeSent>>({});
  const [recommendations, setRecommendations] = useState<Recommendation[]>(SEED_RECOMMENDATIONS);

  // Dev/demo preview override (local only, never grants server-side access).
  const [premiumManual, setPremiumManual] = useState(false);
  // Founder Programme complimentary window (local mirror of the server claim).
  const [premiumUntil, setPremiumUntil] = useState<string | null>(null);
  // Server-verified Premium (RevenueCat entitlement or Founder claim), the
  // authoritative source under real auth. null = not yet hydrated.
  const [serverPremium, setServerPremium] = useState<boolean | null>(null);

  // Founder Badge Programme state.
  const [founderCount, setFounderCount] = useState(0);
  const [isFounder, setIsFounder] = useState(false);
  const [founderQualifiedAt, setFounderQualifiedAt] = useState<string | null>(null);
  const [pendingFounder, setPendingFounder] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Effective Premium. Under real auth ONLY the server-verified entitlement
  // (RevenueCat subscription or Founder claim, checked by the API) counts —
  // the app fails closed (free) until /premium/status confirms, and neither
  // the preview toggle nor any locally-persisted flag can grant it. The local
  // sources only apply to demo sessions without a server account.
  const localFounderWindow =
    !!premiumUntil && Date.now() < new Date(premiumUntil).getTime();
  const isPremium =
    serverAuth && isSignedIn
      ? serverPremium === true
      : premiumManual || localFounderWindow;

  const founderClosed = founderCount >= FOUNDER_CAP;
  const founderRemaining = Math.max(0, FOUNDER_CAP - founderCount);

  useEffect(() => {
    loadData();
  }, []);

  // Calendar entries are private to the signed-in account. They hydrate in a
  // dedicated auth-scoped effect instead of the device-wide loadData() pass so
  // an account switch can never retain or rehydrate another account's schedule.
  useEffect(() => {
    let cancelled = false;
    setCalendarEvents([]);
    if (!authLoaded || !isSignedIn) return;
    const storageKey = calendarEventsStorageKey();
    if (!storageKey) return;
    AsyncStorage.getItem(storageKey)
      .then((stored) => {
        if (!cancelled && stored) setCalendarEvents(JSON.parse(stored));
      })
      .catch(() => {
        // A missing/corrupt local calendar simply starts empty.
      });
    return () => {
      cancelled = true;
    };
  }, [authLoaded, isSignedIn, userId]);

  // Business Hub capability tiers:
  //  • VIEW + CHAT  → everyone (no gate)
  //  • CONNECT (connection requests, matching swipes, collab interest)
  //       → any business account (isBusiness)
  //  • POST (feed posts, collab listings, deals) → business account + Premium
  //       (canPublishBusiness)
  const isBusiness = profile?.accountType === "business";
  const canPublishBusiness = isBusiness && isPremium;

  async function loadData() {
    try {
      const [
        conversationsStr, streakStr, lastOpenStr, circlesStr, bookingsStr, photosStr,
        photoCaptionsStr, photoTrimsStr,
        circleRoomsStr, circleMsgsStr, userPostsStr, suggestedStr, myStoryStr, postCommentsStr,
        houseChatStr, postLikesStr, postSavesStr, postSharesStr,
        likedCommentsStr, myCommentsStr,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CONVERSATIONS),
        AsyncStorage.getItem(STORAGE_KEYS.STREAK),
        AsyncStorage.getItem(STORAGE_KEYS.LAST_OPEN),
        AsyncStorage.getItem(STORAGE_KEYS.CIRCLES),
        AsyncStorage.getItem(STORAGE_KEYS.BOOKINGS),
        AsyncStorage.getItem(STORAGE_KEYS.PHOTOS),
        AsyncStorage.getItem(STORAGE_KEYS.PHOTO_CAPTIONS),
        AsyncStorage.getItem(STORAGE_KEYS.PHOTO_TRIMS),
        AsyncStorage.getItem(STORAGE_KEYS.CIRCLE_ROOMS),
        AsyncStorage.getItem(STORAGE_KEYS.CIRCLE_MSGS),
        AsyncStorage.getItem(STORAGE_KEYS.USER_POSTS),
        AsyncStorage.getItem(STORAGE_KEYS.SUGGESTED),
        AsyncStorage.getItem(STORAGE_KEYS.MY_STORY),
        AsyncStorage.getItem(STORAGE_KEYS.POST_COMMENTS),
        AsyncStorage.getItem(STORAGE_KEYS.HOUSE_CHAT),
        AsyncStorage.getItem(STORAGE_KEYS.POST_LIKES),
        AsyncStorage.getItem(STORAGE_KEYS.POST_SAVES),
        AsyncStorage.getItem(STORAGE_KEYS.POST_SHARES),
        AsyncStorage.getItem(STORAGE_KEYS.LIKED_COMMENTS),
        AsyncStorage.getItem(STORAGE_KEYS.MY_COMMENTS),
      ]);

      // profile, liked, passed, matches and following are server-owned now and
      // are hydrated separately from the backend via the auth effect below.
      if (conversationsStr) setConversations(JSON.parse(conversationsStr));
      if (houseChatStr) setHouseMessages(JSON.parse(houseChatStr));
      if (circlesStr) setCircles(JSON.parse(circlesStr));
      if (bookingsStr) setBookings(JSON.parse(bookingsStr));
      if (photosStr) {
        // Legacy galleries stored plain uri strings; upgrade them to media
        // records so they participate in the central auto-fit system.
        const parsedPhotos = JSON.parse(photosStr) as (string | GalleryPhoto)[];
        setPhotos(parsedPhotos.map(normalizeGalleryPhoto));
      }
      const memoriesStr = await AsyncStorage.getItem(STORAGE_KEYS.MEMORIES);
      if (memoriesStr) setMemories(JSON.parse(memoriesStr));
      const travelStr = await AsyncStorage.getItem(STORAGE_KEYS.TRAVEL_POSTS);
      if (travelStr) setTravelPosts(JSON.parse(travelStr));
      if (photoCaptionsStr) setPhotoCaptions(JSON.parse(photoCaptionsStr));
      if (photoTrimsStr) setPhotoTrims(JSON.parse(photoTrimsStr));
      if (circleRoomsStr) setCircleRooms(JSON.parse(circleRoomsStr));
      if (circleMsgsStr) setCircleMessages(JSON.parse(circleMsgsStr));
      if (userPostsStr) setUserPosts(JSON.parse(userPostsStr));
      if (suggestedStr) {
        const parsedSuggested: CircleRoom[] = JSON.parse(suggestedStr);
        // Private circles require an admin invite and must never be suggested.
        setSuggestedCircles(parsedSuggested.filter((c) => c.visibility === "public"));
      }
      if (myStoryStr) {
        const parsedStory: StorySegment[] = JSON.parse(myStoryStr);
        // Drop expired segments so only the "live" (last 24h) story remains.
        const live = parsedStory.filter((s) => Date.now() - new Date(s.timestamp).getTime() < STORY_TTL_MS);
        setMyStory(live);
        if (live.length !== parsedStory.length) {
          AsyncStorage.setItem(STORAGE_KEYS.MY_STORY, JSON.stringify(live));
        }
      }
      if (postCommentsStr) setPostComments(JSON.parse(postCommentsStr));
      if (likedCommentsStr) setLikedComments(JSON.parse(likedCommentsStr));
      if (myCommentsStr) setMyComments(JSON.parse(myCommentsStr));
      if (postLikesStr) setPostLikes(JSON.parse(postLikesStr));
      if (postSavesStr) setPostSaves(JSON.parse(postSavesStr));
      if (postSharesStr) setPostShares(JSON.parse(postSharesStr));
      const shareStatsStr = await AsyncStorage.getItem(STORAGE_KEYS.SHARE_STATS);
      if (shareStatsStr) setShareStats(JSON.parse(shareStatsStr));

      const [sentVibesStr, receivedVibesStr, earnedBadgesStr, blockedStr, removedFollowersStr] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.SENT_VIBES),
          AsyncStorage.getItem(STORAGE_KEYS.RECEIVED_VIBES),
          AsyncStorage.getItem(STORAGE_KEYS.EARNED_BADGES),
          AsyncStorage.getItem(STORAGE_KEYS.BLOCKED),
          AsyncStorage.getItem(STORAGE_KEYS.REMOVED_FOLLOWERS),
        ]);
      if (sentVibesStr) setSentVibes(JSON.parse(sentVibesStr));
      if (receivedVibesStr) {
        setReceivedVibes(JSON.parse(receivedVibesStr));
      } else {
        // Persist the seed once so timestamps stay stable across restarts —
        // otherwise "trending" (last-7-day vibes) would never truly expire.
        const seed = seedReceivedVibes();
        setReceivedVibes(seed);
        AsyncStorage.setItem(STORAGE_KEYS.RECEIVED_VIBES, JSON.stringify(seed));
      }
      if (earnedBadgesStr) setEarnedBadges(JSON.parse(earnedBadgesStr));
      if (blockedStr) setBlocked(JSON.parse(blockedStr));
      const hiddenFromStr = await AsyncStorage.getItem(STORAGE_KEYS.HIDDEN_FROM);
      if (hiddenFromStr) {
        try {
          const parsed = JSON.parse(hiddenFromStr);
          setHiddenFrom({
            story: Array.isArray(parsed?.story) ? parsed.story : [],
            post: Array.isArray(parsed?.post) ? parsed.post : [],
            feed: Array.isArray(parsed?.feed) ? parsed.feed : [],
            discover: Array.isArray(parsed?.discover) ? parsed.discover : [],
            profile: Array.isArray(parsed?.profile) ? parsed.profile : [],
          });
        } catch {
          // corrupted — keep defaults
        }
      }
      const audienceRestrictionsStr = await AsyncStorage.getItem(
        STORAGE_KEYS.AUDIENCE_RESTRICTIONS,
      );
      if (audienceRestrictionsStr) {
        try {
          const parsed = JSON.parse(audienceRestrictionsStr);
          const loaded: AudienceRestrictions = {
            post: Array.isArray(parsed?.post) ? parsed.post : [],
            story: Array.isArray(parsed?.story) ? parsed.story : [],
            profile: Array.isArray(parsed?.profile) ? parsed.profile : [],
          };
          audienceRestrictionsRef.current = loaded;
          setAudienceRestrictions(loaded);
        } catch {
          // corrupted — keep defaults
        }
      }
      if (removedFollowersStr) setRemovedFollowers(JSON.parse(removedFollowersStr));

      const [flaggedStr, bizPostsStr, bizLikesStr, bizSavesStr, bizConnStr, bizCommentsStr] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.FLAGGED),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_POSTS),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_LIKES),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_SAVES),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_CONNECTIONS),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_COMMENTS),
      ]);
      if (flaggedStr) setFlaggedProfiles(JSON.parse(flaggedStr));
      if (bizPostsStr) setBusinessPosts(JSON.parse(bizPostsStr));
      if (bizLikesStr) setLikedBusinessPosts(JSON.parse(bizLikesStr));
      if (bizSavesStr) setSavedBusinessPosts(JSON.parse(bizSavesStr));
      if (bizConnStr) setBusinessConnections(JSON.parse(bizConnStr));
      if (bizCommentsStr) setBusinessComments(JSON.parse(bizCommentsStr));

      const [
        bizPollVotesStr, bizCollabsStr, bizCollabInterestsStr,
        bizDealsStr, bizDealClaimsStr, bizSwipesStr, bizMatchesStr,
        communityQStr, communityUpvotesStr,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_POLL_VOTES),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_COLLABS),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_COLLAB_INTERESTS),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_DEALS),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_DEAL_CLAIMS),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_SWIPES),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESS_MATCHES),
        AsyncStorage.getItem(STORAGE_KEYS.BIZ_COMMUNITY_QUESTIONS),
        AsyncStorage.getItem(STORAGE_KEYS.BIZ_COMMUNITY_UPVOTES),
      ]);
      if (bizPollVotesStr) setBusinessPollVotes(JSON.parse(bizPollVotesStr));
      if (bizCollabsStr) setCollabOpportunities(JSON.parse(bizCollabsStr));
      if (bizCollabInterestsStr) setCollabInterests(JSON.parse(bizCollabInterestsStr));
      if (bizDealsStr) setBusinessDeals(JSON.parse(bizDealsStr));
      if (bizDealClaimsStr) setClaimedDeals(JSON.parse(bizDealClaimsStr));
      if (bizSwipesStr) setBusinessSwipes(JSON.parse(bizSwipesStr));
      if (bizMatchesStr) setBusinessMatches(JSON.parse(bizMatchesStr));
      if (communityQStr) setBusinessCommunityQuestions(JSON.parse(communityQStr));
      if (communityUpvotesStr) setBusinessCommunityUpvotes(JSON.parse(communityUpvotesStr));

      const [bucketStr, passportStr, communityStr, duoConnectStr] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.BUCKET_LIST),
        AsyncStorage.getItem(STORAGE_KEYS.PASSPORT),
        AsyncStorage.getItem(STORAGE_KEYS.COMMUNITY),
        AsyncStorage.getItem(STORAGE_KEYS.DUO_CONNECT),
      ]);
      if (bucketStr) setBucketList(JSON.parse(bucketStr));
      if (passportStr) setPassport(JSON.parse(passportStr));
      if (duoConnectStr) {
        // Merge over a fresh shape so newly-added fields are never undefined.
        setDuoConnect({ ...freshDuoConnect(), ...JSON.parse(duoConnectStr) });
      } else {
        // Persist the seed once so the rotation anchors stay stable.
        const seed = freshDuoConnect();
        setDuoConnect(seed);
        AsyncStorage.setItem(STORAGE_KEYS.DUO_CONNECT, JSON.stringify(seed));
      }
      if (communityStr) {
        setCommunityQuestions(JSON.parse(communityStr));
      } else {
        // Persist the seed once so timestamps stay stable across restarts —
        // otherwise "trending"/"recent" ordering would keep shifting.
        setCommunityQuestions(MOCK_COMMUNITY_QUESTIONS);
        AsyncStorage.setItem(STORAGE_KEYS.COMMUNITY, JSON.stringify(MOCK_COMMUNITY_QUESTIONS));
      }

      const [
        challengeCompletionsStr, challengeJoinedStr, nearbyStr, nearbyVisStr,
        weekendStr, myWeekendStr, weekendFreeReceivedStr, weekendFreeSentStr, recommendationsStr,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CHALLENGE_COMPLETIONS),
        AsyncStorage.getItem(STORAGE_KEYS.CHALLENGE_JOINED),
        AsyncStorage.getItem(STORAGE_KEYS.NEARBY),
        AsyncStorage.getItem(STORAGE_KEYS.NEARBY_VISIBILITY),
        AsyncStorage.getItem(STORAGE_KEYS.WEEKEND),
        AsyncStorage.getItem(STORAGE_KEYS.MY_WEEKEND),
        AsyncStorage.getItem(STORAGE_KEYS.WEEKEND_FREE_RECEIVED),
        AsyncStorage.getItem(STORAGE_KEYS.WEEKEND_FREE_SENT),
        AsyncStorage.getItem(STORAGE_KEYS.RECOMMENDATIONS),
      ]);
      if (challengeCompletionsStr) {
        setChallengeCompletions(JSON.parse(challengeCompletionsStr));
      } else {
        const seedC = seedChallengeCompletions(weeklyChallenge.id);
        setChallengeCompletions(seedC);
        AsyncStorage.setItem(STORAGE_KEYS.CHALLENGE_COMPLETIONS, JSON.stringify(seedC));
      }
      if (challengeJoinedStr) setJoinedChallenges(JSON.parse(challengeJoinedStr));
      if (nearbyStr) {
        setNearbyActivity(JSON.parse(nearbyStr));
      } else {
        setNearbyActivity(SEED_NEARBY_ACTIVITY);
        AsyncStorage.setItem(STORAGE_KEYS.NEARBY, JSON.stringify(SEED_NEARBY_ACTIVITY));
      }
      if (nearbyVisStr) setNearbyVisibilityState(JSON.parse(nearbyVisStr));
      const matchingStr = await AsyncStorage.getItem(STORAGE_KEYS.MATCHING_ENABLED);
      if (matchingStr) setMatchingEnabledState(JSON.parse(matchingStr) === false ? false : true);
      const pvhStr = await AsyncStorage.getItem(STORAGE_KEYS.PROFILE_VIEW_HISTORY);
      if (pvhStr) setProfileViewHistoryEnabledState(JSON.parse(pvhStr) === false ? false : true);
      if (weekendStr) {
        // Drop availabilities whose weekend has fully passed.
        const parsed: WeekendAvailability[] = JSON.parse(weekendStr);
        const live = parsed.filter((w) => isWeekendActive(w.weekendOf));
        setWeekendAvailability(live);
        if (live.length !== parsed.length) {
          AsyncStorage.setItem(STORAGE_KEYS.WEEKEND, JSON.stringify(live));
        }
      } else {
        setWeekendAvailability(SEED_WEEKEND_AVAILABILITY);
        AsyncStorage.setItem(STORAGE_KEYS.WEEKEND, JSON.stringify(SEED_WEEKEND_AVAILABILITY));
      }
      if (myWeekendStr) {
        const mine: WeekendAvailability = JSON.parse(myWeekendStr);
        // My availability expires after its weekend too.
        if (isWeekendActive(mine.weekendOf)) {
          setMyWeekendAvailability(mine);
        } else {
          AsyncStorage.removeItem(STORAGE_KEYS.MY_WEEKEND);
        }
      }
      if (weekendFreeReceivedStr) {
        // Drop signals whose weekend has fully passed.
        const parsed: WeekendFreeSignal[] = JSON.parse(weekendFreeReceivedStr);
        const live = parsed.filter((w) => isWeekendActive(w.weekendOf));
        setWeekendFreeReceived(live);
        if (live.length !== parsed.length) {
          AsyncStorage.setItem(STORAGE_KEYS.WEEKEND_FREE_RECEIVED, JSON.stringify(live));
        }
      } else {
        setWeekendFreeReceived(SEED_WEEKEND_FREE_RECEIVED);
        AsyncStorage.setItem(STORAGE_KEYS.WEEKEND_FREE_RECEIVED, JSON.stringify(SEED_WEEKEND_FREE_RECEIVED));
      }
      if (weekendFreeSentStr) {
        // Drop sent signals whose weekend has fully passed.
        const parsed: Record<string, WeekendFreeSent> = JSON.parse(weekendFreeSentStr);
        const live: Record<string, WeekendFreeSent> = {};
        for (const [id, entry] of Object.entries(parsed)) {
          if (isWeekendActive(entry.weekendOf)) live[id] = entry;
        }
        setWeekendFreeSent(live);
        if (Object.keys(live).length !== Object.keys(parsed).length) {
          AsyncStorage.setItem(STORAGE_KEYS.WEEKEND_FREE_SENT, JSON.stringify(live));
        }
      }
      if (recommendationsStr) {
        setRecommendations(JSON.parse(recommendationsStr));
      } else {
        setRecommendations(SEED_RECOMMENDATIONS);
        AsyncStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(SEED_RECOMMENDATIONS));
      }

      const premiumStr = await AsyncStorage.getItem(STORAGE_KEYS.PREMIUM);
      if (premiumStr) setPremiumManual(JSON.parse(premiumStr) === true);

      const premiumUntilStr = await AsyncStorage.getItem(STORAGE_KEYS.PREMIUM_UNTIL);
      if (premiumUntilStr) setPremiumUntil(JSON.parse(premiumUntilStr));


      const founderStr = await AsyncStorage.getItem(STORAGE_KEYS.FOUNDER);
      if (founderStr) {
        const f = JSON.parse(founderStr) as FounderState;
        if (typeof f.count === "number") setFounderCount(f.count);
        setIsFounder(!!f.claimed);
        setFounderQualifiedAt(f.qualifiedAt ?? null);
        // Guarantee exactly-once celebration: if the account qualified but never
        // saw (or dismissed) the celebration, re-arm it on next launch.
        if (f.claimed && !f.celebrated) setPendingFounder(true);
      }

      const termsStr = await AsyncStorage.getItem(STORAGE_KEYS.TERMS);
      if (termsStr) setTermsAccepted(JSON.parse(termsStr) === true);

      const usageStr = await AsyncStorage.getItem(STORAGE_KEYS.USAGE);
      if (usageStr) {
        // Backfill any counters added after this blob was persisted (e.g. `vibes`)
        // so legacy usage objects never surface `undefined`/`NaN` in caps.
        const parsedUsage: Usage = { ...freshUsage(), ...JSON.parse(usageStr) };
        const rolled = rollUsage(parsedUsage);
        usageRef.current = rolled;
        setUsage(rolled);
        if (JSON.stringify(rolled) !== usageStr) {
          AsyncStorage.setItem(STORAGE_KEYS.USAGE, JSON.stringify(rolled));
        }
      }

      const today = new Date().toDateString();
      if (streakStr && lastOpenStr) {
        const streak = JSON.parse(streakStr);
        const lastOpen = lastOpenStr;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (lastOpen === today) {
          setStreakDays(streak);
        } else if (lastOpen === yesterday.toDateString()) {
          const newStreak = streak + 1;
          setStreakDays(newStreak);
          await AsyncStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(newStreak));
        } else {
          setStreakDays(1);
          await AsyncStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(1));
        }
      } else {
        setStreakDays(1);
        await AsyncStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(1));
      }
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_OPEN, today);
    } catch (_) {
    } finally {
      setLocalLoaded(true);
    }
  }

  // Pull server-owned state (profile, interactions, discovery feed, matches)
  // for the signed-in user, falling back to the mock directory on failure.
  async function hydrateFromServer() {
    try {
      const me = await getMe();
      myAccountIdRef.current = me.accountId;
      // Tie the RevenueCat customer to this server account so purchases made
      // on the device are verifiable server-side (app_user_id = accountId).
      identifyRevenueCatUser(me.accountId);
      if (me.hasProfile && me.profile) {
        const mp = apiToMyProfile(me.profile);
        setProfile((prev) => {
          // business.links/email/phone and storyCovers are now server-backed.
          // Prefer the server value; fall back to local state only when the
          // server has nothing yet (e.g. saved before the fields existed).
          let next: MyProfile =
            mp.business && prev?.business
              ? {
                  ...mp,
                  business: {
                    ...mp.business,
                    ...(!mp.business.links?.length && prev.business.links?.length
                      ? { links: prev.business.links }
                      : {}),
                    ...(!mp.business.email && prev.business.email
                      ? { email: prev.business.email }
                      : {}),
                    ...(!mp.business.phone && prev.business.phone
                      ? { phone: prev.business.phone }
                      : {}),
                  },
                }
              : mp;
          if (!next.storyCovers?.length && prev?.storyCovers?.length) {
            next = { ...next, storyCovers: prev.storyCovers };
          }
          // Login emails/DOBs are collected at onboarding but not returned by
          // the API profile — carry them locally so verification stays intact.
          if (prev?.email1 && !next.email1) {
            next = {
              ...next,
              email1: prev.email1,
              email2: prev.email2,
              groupEmails: prev.groupEmails,
              dob1: prev.dob1,
              dob2: prev.dob2,
            };
          }
          // Creator Badge status is a frontend-only concept the API doesn't
          // persist yet — carry it over so server hydration doesn't wipe it.
          if (prev?.creator) {
            next = { ...next, creator: prev.creator };
          }
          AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(next));
          return next;
        });
      } else {
        setProfile(null);
      }
      const [inter, feed, matchList, serverRestrictions] = await Promise.all([
        getInteractions(),
        getFeed(),
        getMatches(),
        getAudienceRestrictions(),
      ]);
      setLiked(inter.liked);
      setPassed(inter.passed);
      setMatches(inter.matchedIds);
      setFollowing(inter.following);
      const serverCouples = [...feed.couples, ...matchList.couples].map(apiToCouple);
      const seen = new Set(serverCouples.map((c) => c.id));
      setCouples([...serverCouples, ...MOCK_COUPLES.filter((c) => !seen.has(c.id))]);
      mergeServerAudienceRestrictions(serverRestrictions);
    } catch (_) {
      // Keep the mock directory as a fallback so the app stays usable offline.
    }
    // Social content (posts, stories, vibes, blocks) — each best-effort so a
    // single failing endpoint doesn't take down the rest of hydration.
    try {
      const page = await getPostFeed({ limit: 50 });
      setRemoteFeedPosts(page.posts.map(apiToFeedPost));
      // Seed my reaction state for server posts so hearts/saves render correctly.
      const likedIds = page.posts.filter((p) => p.likedByMe).map((p) => `${SERVER_POST_PREFIX}${p.id}`);
      const savedIds = page.posts.filter((p) => p.savedByMe).map((p) => `${SERVER_POST_PREFIX}${p.id}`);
      if (likedIds.length) {
        setPostLikes((prev) => {
          const updated = [...new Set([...prev, ...likedIds])];
          AsyncStorage.setItem(STORAGE_KEYS.POST_LIKES, JSON.stringify(updated));
          return updated;
        });
      }
      if (savedIds.length) {
        setPostSaves((prev) => {
          const updated = [...new Set([...prev, ...savedIds])];
          AsyncStorage.setItem(STORAGE_KEYS.POST_SAVES, JSON.stringify(updated));
          return updated;
        });
      }
    } catch (_) {}
    try {
      // Reconcile my own server posts: anything live on the server but missing
      // locally (storage wiped / new device) is imported so it stays manageable.
      const { posts: mine } = await getAccountPosts("me");
      const known = new Set(Object.values(serverPostIdsRef.current));
      const missing = mine.filter((p) => !known.has(p.id));
      if (missing.length) {
        setUserPosts((prev) => {
          const localIds = new Set(prev.map((p) => p.id));
          const imported = missing
            .map((p) => {
              const localId = `${SERVER_POST_PREFIX}${p.id}`;
              rememberServerId("post", localId, p.id);
              const first = (p.media ?? [])[0];
              const items = (p.media ?? []).map((m) => ({
                uri: m.url,
                kind: m.kind === "video" ? ("video" as const) : ("image" as const),
              }));
              return {
                id: localId,
                caption: p.caption ?? "",
                media: first
                  ? { uri: first.url, kind: first.kind === "video" ? ("video" as const) : ("image" as const) }
                  : { uri: "", kind: "image" as const },
                mediaItems: items.length > 1 ? items : undefined,
                location: p.location ?? undefined,
                timestamp: p.createdAt,
              } as UserPost;
            })
            .filter((p) => !localIds.has(p.id) && p.media.uri);
          if (!imported.length) return prev;
          const updated = [...prev, ...imported].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
          );
          AsyncStorage.setItem(STORAGE_KEYS.USER_POSTS, JSON.stringify(updated));
          return updated;
        });
      }
    } catch (_) {}
    try {
      const { stories: srvStories } = await getStories();
      const grouped: Record<string, StorySegment[]> = {};
      for (const s of srvStories) {
        (grouped[s.accountId] ??= []).push(apiToStorySegment(s));
      }
      setRemoteStories(grouped);
    } catch (_) {}
    try {
      const { received } = await getVibes();
      if (received.length) {
        setReceivedVibes((prev) => {
          const have = new Set(prev.map((v) => v.id));
          const incoming = received
            .filter((v) => !have.has(`${SERVER_POST_PREFIX}${v.id}`))
            .map((v) => ({
              id: `${SERVER_POST_PREFIX}${v.id}`,
              fromCoupleId: v.fromAccountId,
              vibeId: v.vibeId,
              timestamp: v.createdAt,
            }));
          if (!incoming.length) return prev;
          const updated = [...incoming, ...prev];
          AsyncStorage.setItem(STORAGE_KEYS.RECEIVED_VIBES, JSON.stringify(updated));
          return updated;
        });
      }
    } catch (_) {}
    try {
      const { blocked: srvBlocked } = await getBlocks();
      if (srvBlocked.length) {
        setBlocked((prev) => {
          const updated = [...new Set([...prev, ...srvBlocked])];
          if (updated.length === prev.length) return prev;
          AsyncStorage.setItem(STORAGE_KEYS.BLOCKED, JSON.stringify(updated));
          return updated;
        });
      }
    } catch (_) {}
  }

  // The app is frontend-only with no backend session, so the API client has no
  // bearer token to send. Keep the getter registered (returning null) so any
  // authenticated server calls fail gracefully and fall back to local state.
  useEffect(() => {
    setAuthTokenGetter(() => getToken());
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  useEffect(() => {
    if (!authLoaded) return;
    let cancelled = false;
    // Re-gate routing on every auth transition so navigation can't act on a
    // stale (null) profile before this effect restores or clears it.
    setAuthResolved(false);
    (async () => {
      if (isSignedIn) {
        // Local state on this device belongs to ONE account. If a different
        // real user signs in on the same device, wipe everything local before
        // restoring so they never see (or inherit) the previous user's data.
        const currentOwner = (userEmail ?? "").trim().toLowerCase();
        if (serverAuth && currentOwner) {
          try {
            const storedOwner = await AsyncStorage.getItem(OWNER_KEY);
            if (storedOwner && storedOwner !== currentOwner) {
              // Itineraries are already isolated by immutable account ID.
              // Preserve them when switching accounts; keep the existing
              // cleanup for all legacy device-wide state.
              const keys = await AsyncStorage.getAllKeys();
              await AsyncStorage.multiRemove(keys.filter((key) => !key.startsWith(ITINERARY_STORAGE_PREFIX)));
              setCalendarEvents([]);
              setFounderCount(0);
              setIsFounder(false);
              setFounderQualifiedAt(null);
              setPremiumUntil(null);
              setTermsAccepted(false);
            }
            await AsyncStorage.setItem(OWNER_KEY, currentOwner);
          } catch (_) {
            // Owner bookkeeping is best-effort; hydration continues below.
          }
        }
        // Restore the locally-persisted profile first so routing has it even
        // when the backend is unreachable. Server hydration is best-effort
        // and only refines the local profile.
        try {
          const profileStr = await AsyncStorage.getItem(STORAGE_KEYS.PROFILE);
          if (!cancelled && profileStr) setProfile(JSON.parse(profileStr));
        } catch (_) {
          // Ignore a corrupt local profile; hydrateFromServer may still recover.
        }
        await hydrateFromServer();
      } else {
        setProfile(null);
        setLiked([]);
        setPassed([]);
        setMatches([]);
        setFollowing([]);
        setCouples(MOCK_COUPLES);
      }
      if (!cancelled) setAuthResolved(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoaded, isSignedIn]);

  /**
   * Upload any device-local media URIs (profile photo, cover, business logo,
   * story covers) to object storage and return the profile with server URLs
   * swapped in. Uploads are best-effort: on failure the local URI is kept so
   * the app keeps working offline. Returns null when nothing changed.
   */
  async function syncProfileMedia(p: MyProfile): Promise<MyProfile | null> {
    if (!serverAuth) return null;
    let changed = false;
    let next: MyProfile = { ...p };

    const maybeUpload = async (uri: string | undefined) => {
      if (!isLocalUri(uri)) return null;
      return uploadMediaToServer(uri);
    };

    const [photo, cover, logo] = await Promise.all([
      maybeUpload(next.profilePhoto),
      maybeUpload(next.coverPhoto),
      maybeUpload(next.business?.logo),
    ]);
    if (photo) {
      next.profilePhoto = photo;
      changed = true;
    }
    if (cover) {
      next.coverPhoto = cover;
      changed = true;
    }
    if (logo && next.business) {
      next.business = { ...next.business, logo };
      changed = true;
    }
    if (next.storyCovers?.length) {
      const covers = await Promise.all(
        next.storyCovers.map(async (c) => (await maybeUpload(c)) ?? c),
      );
      if (covers.some((c, i) => c !== next.storyCovers![i])) {
        next.storyCovers = covers;
        changed = true;
      }
    }
    return changed ? next : null;
  }

  /**
   * Background media sync used by the update paths: upload local URIs, then
   * persist + re-push the profile with server URLs. Fire-and-forget.
   */
  function syncProfileMediaLater(p: MyProfile) {
    syncProfileMedia(p)
      .then((synced) => {
        if (!synced) return;
        setProfile((prev) => {
          if (!prev) return prev;
          const merged: MyProfile = {
            ...prev,
            profilePhoto:
              prev.profilePhoto === p.profilePhoto ? synced.profilePhoto : prev.profilePhoto,
            coverPhoto:
              prev.coverPhoto === p.coverPhoto ? synced.coverPhoto : prev.coverPhoto,
            storyCovers:
              JSON.stringify(prev.storyCovers ?? []) === JSON.stringify(p.storyCovers ?? [])
                ? synced.storyCovers
                : prev.storyCovers,
            business:
              prev.business && synced.business && prev.business.logo === p.business?.logo
                ? { ...prev.business, logo: synced.business.logo }
                : prev.business,
          };
          AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(merged));
          queuedPutProfile(myProfileToInput(merged)).catch(() => {});
          return merged;
        });
      })
      .catch(() => {});
  }

  async function setupProfile(data: Omit<MyProfile, "coupleLevel">) {
    // Under real auth the Clerk login email is the account's primary identity:
    // always carry it as email1 so it gets reserved with the profile, even if
    // the onboarding form left it blank.
    const sessionEmail = (userEmail ?? "").trim().toLowerCase();
    const withIdentity =
      serverAuth && sessionEmail && !data.email1?.trim()
        ? { ...data, email1: sessionEmail }
        : data;
    const fullProfile: MyProfile = { ...withIdentity, coupleLevel: 1 };
    setProfile(fullProfile);
    // New accounts start with location sharing OFF — the user opts in later
    // from Nearby's privacy controls if they want to be visible.
    setNearbyVisibilityState("hidden");
    AsyncStorage.setItem(STORAGE_KEYS.NEARBY_VISIBILITY, JSON.stringify("hidden")).catch(() => {});
    // Fresh account: claim the baseline synchronously so the baseline effect
    // won't silently seed "onboarding", mark it ready so completion thresholds
    // can fire, then show the invite prompt for the onboarding milestone.
    inviteBaselineRef.current = true;
    setInviteBaselineReady(true);
    triggerInviteMilestone("onboarding");
    setConversations(INITIAL_CONVERSATIONS);
    setHouseMessages([]);
    const freshDuo = freshDuoConnect();
    setDuoConnect(freshDuo);
    setCircles(EMPTY_CIRCLES);
    setBookings(MOCK_BOOKINGS);
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(fullProfile)),
      AsyncStorage.setItem(STORAGE_KEYS.HOUSE_CHAT, JSON.stringify([])),
      AsyncStorage.setItem(STORAGE_KEYS.DUO_CONNECT, JSON.stringify(freshDuo)),
      AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(INITIAL_CONVERSATIONS)),
      AsyncStorage.setItem(STORAGE_KEYS.CIRCLES, JSON.stringify(EMPTY_CIRCLES)),
      AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(MOCK_BOOKINGS)),
    ]);
    // Persist the profile to the backend, then re-hydrate so the server-issued
    // profile (ids, derived fields, feed) becomes the source of truth.
    try {
      // Upload any device-local photos first so the server stores real URLs.
      const synced = await syncProfileMedia(fullProfile);
      const toSave = synced ?? fullProfile;
      if (synced) {
        setProfile(synced);
        AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(synced)).catch(() => {});
      }
      await queuedPutProfile(myProfileToInput(toSave));
      await hydrateFromServer();
    } catch (_) {
      // Network failure: keep the local profile so onboarding still completes.
    }
  }

  async function saveCredentials(entries: { email: string; password: string }[]) {
    const valid = entries.filter((e) => e.email.trim() && e.password);
    if (valid.length === 0) return;
    // Accumulate the registry across accounts so previously-used emails and
    // passwords stay reserved and cannot be reused by a different user.
    const existingRaw = await AsyncStorage.getItem(STORAGE_KEYS.CREDENTIALS);
    const record: Record<string, StoredCredential> = existingRaw ? JSON.parse(existingRaw) : {};
    for (const e of valid) {
      record[e.email.trim().toLowerCase()] = await hashPassword(e.password);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(record));

    const fpRaw = await AsyncStorage.getItem(STORAGE_KEYS.PASSWORD_FPS);
    const fps: string[] = fpRaw ? JSON.parse(fpRaw) : [];
    for (const e of valid) {
      const fp = await passwordFingerprint(e.password);
      if (!fps.includes(fp)) fps.push(fp);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.PASSWORD_FPS, JSON.stringify(fps));
  }

  // True if this email already belongs to a registered account/member.
  // Under real auth this asks the server (authoritative across all accounts);
  // offline/local mode falls back to the on-device credential registry.
  async function isEmailRegistered(email: string): Promise<boolean> {
    const normalized = email.trim().toLowerCase();
    if (serverAuth) {
      try {
        const res = await checkUniqueness({ emails: [normalized] });
        if (res.takenEmails.includes(normalized)) return true;
      } catch (_) {
        // Server unreachable — fall through to the local registry.
      }
    }
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.CREDENTIALS);
    if (!raw) return false;
    const record = JSON.parse(raw) as Record<string, unknown>;
    return Object.prototype.hasOwnProperty.call(record, normalized);
  }

  // Permanently delete the account on the server (cascades profile, media
  // references, founder claim, member emails). Throws on failure so callers
  // can abort the local wipe — otherwise a transient network error would look
  // like a completed deletion while the server account lives on.
  async function deleteServerAccount(): Promise<void> {
    if (!serverAuth) return;
    await deleteAccountApi();
  }

  async function getSharedAccountMembers(): Promise<AccountMembersResponse | null> {
    if (!serverAuth) return null;
    return getAccountMembers();
  }

  async function sendSecondPersonInvite(
    name: string,
    email: string,
  ): Promise<AccountMembersResponse> {
    if (!serverAuth) {
      throw new Error("Invitations need an internet-connected app sign-in.");
    }
    return sendSecondPersonInvitation({ name, email: email.trim().toLowerCase() });
  }

  // Server-side account-name uniqueness (couples/duos/groups; business exempt).
  // Returns null when the server can't be reached so callers can fall back to
  // the local taken-pool check.
  async function isAccountNameTakenOnServer(name: string): Promise<boolean | null> {
    if (!serverAuth || !name.trim()) return null;
    try {
      const res = await checkUniqueness({ accountName: name.trim() });
      return res.accountNameTaken;
    } catch (_) {
      return null;
    }
  }

  // Validate an email + password against the stored credential registry. Used by
  // the local sign-in screen (frontend-only auth, no backend session).
  async function verifyCredentials(email: string, password: string): Promise<boolean> {
    if (!email.trim() || !password) return false;
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.CREDENTIALS);
    if (!raw) return false;
    const record = JSON.parse(raw) as Record<string, StoredCredential>;
    const credential = record[email.trim().toLowerCase()];
    if (!credential) return false;
    return verifyPassword(password, credential);
  }

  // True if this exact password is already in use by another account/member.
  async function isPasswordRegistered(password: string): Promise<boolean> {
    if (!password) return false;
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PASSWORD_FPS);
    if (!raw) return false;
    const fps = JSON.parse(raw) as string[];
    const fp = await passwordFingerprint(password);
    return fps.includes(fp);
  }

  function updateProfile(partial: Partial<MyProfile>) {
    setProfile((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updated));
      // Fire-and-forget sync to the backend; local state stays authoritative
      // for the UI so edits feel instant even on a slow connection.
      queuedPutProfile(myProfileToInput(updated)).catch(() => {});
      // Then upload any newly-picked local photos and re-push server URLs.
      syncProfileMediaLater(updated);
      return updated;
    });
  }

  // Set one of the two Live Story cover images (slot 0 = left, 1 = right).
  // Kept atomic via the functional updater so rapid back-to-back picks (e.g.
  // filling both slots) don't clobber each other.
  function setStoryCover(slot: number, uri: string) {
    setProfile((prev) => {
      if (!prev) return prev;
      const covers = [...(prev.storyCovers ?? [])];
      while (covers.length < 2) covers.push("");
      covers[slot] = uri;
      const updated = { ...prev, storyCovers: covers };
      AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updated));
      queuedPutProfile(myProfileToInput(updated)).catch(() => {});
      syncProfileMediaLater(updated);
      return updated;
    });
  }

  function clearStoryCover(slot: number) {
    setProfile((prev) => {
      if (!prev) return prev;
      const covers = [...(prev.storyCovers ?? [])];
      while (covers.length < 2) covers.push("");
      covers[slot] = "";
      const updated = { ...prev, storyCovers: covers.some(Boolean) ? covers : [] };
      AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updated));
      queuedPutProfile(myProfileToInput(updated)).catch(() => {});
      return updated;
    });
  }

  function commitUsage(next: Usage) {
    usageRef.current = next;
    setUsage(next);
    AsyncStorage.setItem(STORAGE_KEYS.USAGE, JSON.stringify(next));
  }

  function bumpUsage(patch: (u: Usage) => Usage) {
    commitUsage(patch(rollUsage(usageRef.current)));
  }

  function revealLike(id: string): boolean {
    if (isPremium) return true;
    const rolled = rollUsage(usageRef.current);
    if (rolled.revealedIds.includes(id)) {
      if (rolled !== usageRef.current) commitUsage(rolled);
      return true;
    }
    if (rolled.reveals >= FREE_LIMITS.revealsPerDay) {
      if (rolled !== usageRef.current) commitUsage(rolled);
      return false;
    }
    commitUsage({
      ...rolled,
      reveals: rolled.reveals + 1,
      revealedIds: [...rolled.revealedIds, id],
    });
    return true;
  }

  function promptUpgrade(opts?: { title?: string; message?: string }) {
    setUpgradePrompt({
      title: opts?.title ?? "DuoDate Premium ✦",
      message: opts?.message ?? "Upgrade to unlock the full DuoDate experience.",
    });
  }

  function dismissUpgrade() {
    setUpgradePrompt(null);
  }

  // Called after a successful RevenueCat purchase (see app/premium.tsx). The
  // server re-verifies the entitlement, so this is a refresh — not a grant.
  // Without real auth (local demo sessions) it falls back to the local flag.
  async function upgradeToPremium(): Promise<boolean> {
    if (serverAuth && isSignedIn) {
      const premium = await refreshPremiumStatus();
      setUpgradePrompt(null);
      return premium;
    } else {
      setPremiumManual(true);
      AsyncStorage.setItem(STORAGE_KEYS.PREMIUM, JSON.stringify(true));
      setUpgradePrompt(null);
      return true;
    }
  }

  // Records acceptance of the Terms & the Founder Programme rules. Required
  // before an account can qualify for the founding badge.
  function acceptTerms() {
    setTermsAccepted(true);
    AsyncStorage.setItem(STORAGE_KEYS.TERMS, JSON.stringify(true));
  }

  function dismissFounderCelebration() {
    setPendingFounder(false);
    // Persist that the one-time celebration has been seen so it never re-fires.
    const record: FounderState = {
      count: founderCount,
      claimed: true,
      qualifiedAt: founderQualifiedAt,
      celebrated: true,
    };
    AsyncStorage.setItem(STORAGE_KEYS.FOUNDER, JSON.stringify(record));
  }

  // ── Creator Badge (free, application-based verification) ──
  // Becoming a creator is instant — there is no verification/review step.
  // Creators simply switch it on; breaching the guidelines can get it removed.
  function applyCreator(input: CreatorApplyInput) {
    updateProfile({
      creator: {
        status: "approved",
        categories: input.categories,
        description: input.description.trim(),
        links: input.links,
        joinedAt: new Date().toISOString(),
      },
    });
  }

  function updateCreatorProfile(partial: Partial<CreatorProfile>) {
    if (!profile?.creator) return;
    updateProfile({ creator: { ...profile.creator, ...partial } });
  }

  function removeCreator() {
    updateProfile({ creator: undefined });
  }

  async function likeCouple(id: string): Promise<boolean> {
    const newLiked = [...liked, id];
    setLiked(newLiked);
    bumpUsage((u) => ({ ...u, swipes: u.swipes + 1, likes: u.likes + 1 }));

    // The server decides whether a like produces a match (mutual like).
    let isMatch = false;
    try {
      const res = await createLike({ toId: id });
      isMatch = res.matched;
    } catch (_) {
      // Offline fallback: keep the demo's match feel without a backend round-trip.
      isMatch = Math.random() < 0.75;
    }

    let createdConversation = false;
    if (isMatch && !matches.includes(id)) {
      setMatches([...matches, id]);
      if (!conversations[id]) {
        createdConversation = true;
        const icebreaker: MessageItem = {
          id: Date.now().toString(),
          text: "You matched! Send them a message to get the conversation started.",
          senderId: "system",
          timestamp: new Date().toISOString(),
        };
        const newConversations = { ...conversations, [id]: [icebreaker] };
        setConversations(newConversations);
        AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(newConversations));
      }
    }
    setLastSwipe({ id, action: "like", matched: isMatch, createdConversation });
    return isMatch;
  }

  function passCouple(id: string) {
    setPassed([...passed, id]);
    bumpUsage((u) => ({ ...u, swipes: u.swipes + 1 }));
    setLastSwipe({ id, action: "pass", matched: false, createdConversation: false });
    createPass({ toId: id }).catch(() => {});
  }

  // Premium "Rewind" — reverts the most recent swipe: pulls the couple back out
  // of liked/passed, refunds the usage counters, and (for an accidental match)
  // removes the match + its seeded conversation. Returns false when there is
  // nothing to undo. Premium gating is enforced at the call site.
  function undoSwipe(): boolean {
    const last = lastSwipe;
    if (!last) return false;

    if (last.action === "like") {
      setLiked((prev) => prev.filter((x) => x !== last.id));
      bumpUsage((u) => ({
        ...u,
        swipes: Math.max(0, u.swipes - 1),
        likes: Math.max(0, u.likes - 1),
      }));
      if (last.matched) {
        setMatches((prev) => {
          const next = prev.filter((x) => x !== last.id);
          AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(next));
          return next;
        });
        // Only remove the conversation if THIS swipe seeded it — a pre-match DM
        // thread (premium "Message any duo") must survive a rewind.
        if (last.createdConversation) {
          setConversations((prev) => {
            if (!prev[last.id]) return prev;
            const next = { ...prev };
            delete next[last.id];
            AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(next));
            return next;
          });
        }
      }
    } else {
      setPassed((prev) => prev.filter((x) => x !== last.id));
      bumpUsage((u) => ({ ...u, swipes: Math.max(0, u.swipes - 1) }));
    }

    setLastSwipe(null);
    return true;
  }

  function sendMessage(
    coupleId: string,
    text: string,
    extra?: { kind?: MessageItem["kind"]; meta?: MessageItem["meta"] },
  ) {
    const isServerPeer = serverAuth && !isMockId(coupleId);
    const newMessage: MessageItem = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text,
      senderId: "me",
      timestamp: new Date().toISOString(),
      kind: extra?.kind,
      meta: extra?.meta,
      // Server-backed sends start pending — no delivered/read ticks until
      // the server confirms the message actually exists.
      ...(isServerPeer ? { status: "pending" as const, read: false } : {}),
    };
    // Functional updater so rapid sends accumulate instead of clobbering.
    setConversations((prev) => {
      const updated = { ...prev, [coupleId]: [...(prev[coupleId] ?? []), newMessage] };
      AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });
    if (isServerPeer) deliverMessage(coupleId, newMessage);
  }

  // ── Server message delivery with bounded retries ─────────────────────
  // Definitive rejections (4xx: unmatched without Premium, blocked, gone)
  // mark the message failed immediately; transient/network failures retry up
  // to MAX_SEND_ATTEMPTS via the polling loop, then fail. Failed messages
  // are shown as "Not delivered" and can be retried by tapping.
  const MAX_SEND_ATTEMPTS = 3;
  const sendAttemptsRef = useRef<Record<string, number>>({});
  const inFlightSendsRef = useRef<Set<string>>(new Set());

  function updateMessage(peerId: string, messageId: string, fn: (m: MessageItem) => MessageItem | null) {
    setConversations((prev) => {
      const msgs = prev[peerId];
      if (!msgs) return prev;
      const nextMsgs = msgs.flatMap((m) => {
        if (m.id !== messageId) return [m];
        const out = fn(m);
        return out ? [out] : [];
      });
      const updated = { ...prev, [peerId]: nextMsgs };
      AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });
  }

  function deliverMessage(peerId: string, message: MessageItem) {
    if (inFlightSendsRef.current.has(message.id)) return;
    inFlightSendsRef.current.add(message.id);
    sendAttemptsRef.current[message.id] = (sendAttemptsRef.current[message.id] ?? 0) + 1;
    sendChatMessage(peerId, {
      text: message.text,
      kind: message.kind,
      meta: message.meta as Record<string, unknown> | undefined,
      // Idempotency key: retries of this optimistic message can never create
      // a duplicate server row.
      clientId: message.id,
    })
      .then((created) => {
        delete sendAttemptsRef.current[message.id];
        const srvId = `${SERVER_POST_PREFIX}${created.id}`;
        setConversations((prev) => {
          const msgs = prev[peerId];
          if (!msgs) return prev;
          // If a poll already delivered the server copy, drop the temp
          // message instead of renaming it (avoids duplicate rows/keys).
          const hasServerCopy = msgs.some((m) => m.id === srvId);
          const nextMsgs = hasServerCopy
            ? msgs.filter((m) => m.id !== message.id)
            : msgs.map((m) =>
                m.id === message.id
                  ? { ...m, id: srvId, timestamp: created.createdAt, status: undefined, read: false }
                  : m,
              );
          const updated = { ...prev, [peerId]: nextMsgs };
          AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
          return updated;
        });
      })
      .catch((err: unknown) => {
        const httpStatus = (err as { response?: { status?: number } })?.response?.status;
        const definitive = typeof httpStatus === "number" && httpStatus >= 400 && httpStatus < 500;
        const exhausted = (sendAttemptsRef.current[message.id] ?? 0) >= MAX_SEND_ATTEMPTS;
        if (definitive || exhausted) {
          delete sendAttemptsRef.current[message.id];
          updateMessage(peerId, message.id, (m) => ({ ...m, status: "failed" }));
        }
        // Otherwise stay pending — the polling loop retries it.
      })
      .finally(() => {
        inFlightSendsRef.current.delete(message.id);
      });
  }

  /** Tap-to-retry for a failed message. */
  function retryMessage(peerId: string, messageId: string) {
    const msg = (conversations[peerId] ?? []).find((m) => m.id === messageId);
    if (!msg || isMockId(peerId)) return;
    delete sendAttemptsRef.current[messageId];
    updateMessage(peerId, messageId, (m) => ({ ...m, status: "pending" }));
    deliverMessage(peerId, { ...msg, status: "pending" });
  }

  // ── Real chat sync (server accounts) ─────────────────────────────────
  // Replace a peer's thread with the server list, keeping local messages
  // that haven't reached the server yet (pending/offline sends).
  async function syncPeerMessages(peerId: string) {
    if (!serverAuth || isMockId(peerId)) return;
    try {
      const { messages } = await getChatMessages(peerId);
      const serverItems = messages.map((m) => apiToMessageItem(m, myAccountIdRef.current));
      const serverIds = new Set(serverItems.map((m) => m.id));
      // Temp ids the server already knows (idempotent sends that committed
      // even though our request/response was lost) — drop those local copies.
      const serverClientIds = new Set(messages.map((m) => m.clientId).filter(Boolean));
      let toRetry: MessageItem[] = [];
      setConversations((prev) => {
        const localPending = (prev[peerId] ?? []).filter(
          (m) =>
            !m.id.startsWith(SERVER_POST_PREFIX) &&
            m.senderId === "me" &&
            !serverIds.has(m.id) &&
            !serverClientIds.has(m.id),
        );
        toRetry = localPending.filter(
          (m) => m.status === "pending" && !inFlightSendsRef.current.has(m.id),
        );
        const merged = [...serverItems, ...localPending].sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
        );
        const updated = { ...prev, [peerId]: merged };
        AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
        return updated;
      });
      // Retry pending sends that never reached the server (bounded attempts).
      for (const m of toRetry) deliverMessage(peerId, m);
    } catch (_) {}
  }

  const lastSeenMsgRef = useRef<Record<string, string>>({});
  // Live mirror of conversations for the polling interval (closure is stale).
  const conversationsRef = useRef(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);
  async function syncConversations() {
    if (!serverAuth) return;
    // Retry any pending sends first — independent of the server conversation
    // list, so brand-new threads and unchanged threads still get retried
    // (deliverMessage is bounded by attempts + in-flight tracking).
    for (const [peerId, msgs] of Object.entries(conversationsRef.current)) {
      if (isMockId(peerId)) continue;
      for (const m of msgs) {
        if (m.status === "pending" && !inFlightSendsRef.current.has(m.id)) {
          deliverMessage(peerId, m);
        }
      }
    }
    try {
      const { conversations: convs } = await getConversations();
      const unread: Record<string, number> = {};
      for (const c of convs) {
        unread[c.peerId] = c.unread;
        const lastId = c.lastMessage?.id;
        if (lastId && lastSeenMsgRef.current[c.peerId] !== lastId) {
          lastSeenMsgRef.current[c.peerId] = lastId;
          syncPeerMessages(c.peerId);
        }
      }
      setServerUnread(unread);
    } catch (_) {}
    try {
      const { events } = await getActivity();
      setServerActivity(events);
    } catch (_) {}
  }

  /** Mark a real conversation read (clears ticks/unread on both sides). */
  function markChatRead(peerId: string) {
    if (!serverAuth || isMockId(peerId)) return;
    setServerUnread((prev) => (prev[peerId] ? { ...prev, [peerId]: 0 } : prev));
    markConversationReadApi(peerId).catch(() => {});
  }

  /** Mark the whole activity feed read (opening the bell screen). */
  function markActivityAllRead() {
    if (!serverAuth) return;
    setServerActivity((prev) => prev.map((e) => (e.read ? e : { ...e, read: true })));
    markActivityReadApi().catch(() => {});
  }

  // ── Realtime channel (WebSocket) ─────────────────────────────────────
  // Messages, read receipts and activity events are pushed instantly while
  // the socket is up; the polling loop below stands down to a slow safety
  // net and resumes full fallback polling whenever the socket drops.

  /** Merge a pushed server message into the right thread (dedupes optimistic sends). */
  function applyRealtimeMessage(m: ApiChatMessage) {
    const myId = myAccountIdRef.current;
    const peerId = myId && m.fromAccountId === myId ? m.toAccountId : m.fromAccountId;
    if (isMockId(peerId)) return;
    const item = apiToMessageItem(m, myId);
    // Remember the newest id so the next conversation poll doesn't re-fetch.
    lastSeenMsgRef.current[peerId] = m.id;
    setConversations((prev) => {
      const msgs = prev[peerId] ?? [];
      if (msgs.some((x) => x.id === item.id)) return prev;
      // Our own send echoed back: drop the optimistic temp copy (clientId = temp id).
      const base = m.clientId ? msgs.filter((x) => x.id !== m.clientId) : msgs;
      const merged = [...base, item].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      );
      const updated = { ...prev, [peerId]: merged };
      AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });
    if (myId && m.toAccountId === myId && !m.readAt) {
      setServerUnread((prev) => ({ ...prev, [peerId]: (prev[peerId] ?? 0) + 1 }));
    }
  }

  /** Peer read our messages — flip ticks blue instantly. */
  function applyRealtimeRead(peerId: string) {
    setConversations((prev) => {
      const msgs = prev[peerId];
      if (!msgs) return prev;
      let changed = false;
      const next = msgs.map((x) => {
        if (x.senderId === "me" && !x.read) {
          changed = true;
          return { ...x, read: true };
        }
        return x;
      });
      if (!changed) return prev;
      const updated = { ...prev, [peerId]: next };
      AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });
  }

  useEffect(() => {
    if (!serverAuth || !isSignedIn || isLoading) return;
    const domain = process.env.EXPO_PUBLIC_DOMAIN;
    if (!domain) return;
    let closed = false;
    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    const schedule = () => {
      if (closed || retry) return;
      const delay = Math.min(30_000, 2_000 * 2 ** attempt++);
      retry = setTimeout(() => {
        retry = null;
        connect();
      }, delay);
    };
    const connect = async () => {
      let token: string | null = null;
      try {
        token = await getToken();
      } catch {}
      if (closed) return;
      if (!token) {
        schedule();
        return;
      }
      try {
        ws = new WebSocket(`wss://${domain}/api/realtime?token=${encodeURIComponent(token)}`);
      } catch {
        schedule();
        return;
      }
      ws.onopen = () => {
        if (closed) return;
        attempt = 0;
        realtimeConnectedRef.current = true;
        setRealtimeConnected(true);
        // Catch up on anything missed while disconnected.
        syncConversations();
      };
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data));
          if (data?.type === "message" && data.message) {
            applyRealtimeMessage(data.message as ApiChatMessage);
          } else if (data?.type === "read" && data.peerId) {
            applyRealtimeRead(String(data.peerId));
          } else if (data?.type === "activity") {
            getActivity()
              .then(({ events }) => setServerActivity(events))
              .catch(() => {});
          }
        } catch {}
      };
      ws.onerror = () => {};
      ws.onclose = () => {
        realtimeConnectedRef.current = false;
        setRealtimeConnected(false);
        if (!closed) schedule();
      };
    };
    connect();
    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      realtimeConnectedRef.current = false;
      setRealtimeConnected(false);
      try {
        ws?.close();
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverAuth, isSignedIn, isLoading]);

  // Poll for new messages + activity while signed in to a real account.
  // Full 12s polling is the FALLBACK when the realtime socket is down; while
  // it's connected we keep only a slow (~60s) safety-net sync.
  useEffect(() => {
    if (!serverAuth || !isSignedIn || isLoading) return;
    syncConversations();
    let tick = 0;
    const t = setInterval(() => {
      tick += 1;
      if (realtimeConnectedRef.current && tick % 5 !== 0) return;
      syncConversations();
    }, 12_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverAuth, isSignedIn, isLoading]);

  // House chat — a shared, in-app space where the holders of this account
  // (couple/duo/group members) can talk to each other. Frontend-only and
  // persisted locally; `senderName` identifies which member is speaking.
  function sendHouseMessage(text: string, senderName: string, shared?: SharedContentPreview) {
    const trimmed = text.trim();
    if (!trimmed && !shared) return;
    const newMessage: HouseMessage = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text: trimmed,
      senderName,
      timestamp: new Date().toISOString(),
      ...(shared ? { shared } : {}),
    };
    // Functional updater so rapid sends accumulate instead of clobbering.
    setHouseMessages((prev) => {
      const updated = [...prev, newMessage];
      AsyncStorage.setItem(STORAGE_KEYS.HOUSE_CHAT, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Featured Placements — paid promotion campaigns (simulated Stripe) ──
  // Eligibility: Business Badge accounts or approved Creator Badge accounts.
  const canPromote = isBusiness || profile?.creator?.status === "approved";

  function persistCampaigns(updated: Campaign[]) {
    AsyncStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(updated)).catch(() => {});
  }

  function createCampaign(input: CreateCampaignInput): { ok: boolean; campaign?: Campaign; reason?: string } {
    if (!canPromote) {
      return { ok: false, reason: "Promotions are available to Business and Creator badge accounts." };
    }
    // Moderation: every ad passes a Community Guidelines scan before review.
    const reason = moderateCampaignContent(`${input.contentTitle} ${input.contentSubtitle ?? ""}`);
    const advertiserName =
      profile?.accountType === "business"
        ? profile.business?.name || profile.name1
        : formatProfileNames(profile?.name1, profile?.name2);
    // Every ad needs a working CTA destination: fall back to the advertiser's
    // in-app profile when no explicit route/website was provided.
    const fallbackRoute =
      input.contentType === "business" ? "/business/me" : "/couple/me";
    const campaign: Campaign = {
      ...input,
      route: input.route || (input.websiteUrl ? undefined : fallbackRoute),
      id: "cmp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      createdAt: new Date().toISOString(),
      status: reason ? "rejected" : "in_review",
      rejectionReason: reason ?? undefined,
      advertiserName,
      payment: {
        method: "card",
        last4: input.payment.last4,
        receiptId: "rcpt_" + Math.random().toString(36).slice(2, 10),
        paidAt: new Date().toISOString(),
      },
    };
    setCampaigns((prev) => {
      const updated = [campaign, ...prev];
      persistCampaigns(updated);
      return updated;
    });
    return reason ? { ok: false, reason, campaign } : { ok: true, campaign };
  }

  /**
   * Pause/resume/cancel a campaign ("approved" clears a pause).
   * Delivery bookkeeping: pausing stamps pausedAt (metrics freeze), resuming
   * folds the pause into pausedMs (end date extends), cancelling stamps
   * endedAt so accrued metrics/spend are retained.
   */
  function setCampaignState(id: string, status: "paused" | "approved" | "cancelled") {
    const nowIso = new Date().toISOString();
    setCampaigns((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== id) return c;
        const pausedSoFar =
          (c.pausedMs ?? 0) +
          (c.pausedAt ? Math.max(0, Date.now() - new Date(c.pausedAt).getTime()) : 0);
        if (status === "paused") return { ...c, status, pausedAt: nowIso };
        if (status === "cancelled")
          // Freeze at the pause point if already paused (don't fold the live
          // pause into pausedMs — elapsed is measured up to endedAt).
          return { ...c, status, endedAt: c.pausedAt ?? nowIso, pausedMs: c.pausedMs ?? 0, pausedAt: undefined };
        // resume
        return { ...c, status, pausedMs: pausedSoFar, pausedAt: undefined };
      });
      persistCampaigns(updated);
      return updated;
    });
  }

  // ── Message reactions — toggle an emoji on a chat message ──
  function toggleEmoji(list: string[] | undefined, emoji: string): string[] {
    const cur = list ?? [];
    return cur.includes(emoji) ? cur.filter((e) => e !== emoji) : [...cur, emoji];
  }

  function reactToMessage(coupleId: string, messageId: string, emoji: string) {
    setConversations((prev) => {
      const msgs = prev[coupleId];
      if (!msgs) return prev;
      const updated = {
        ...prev,
        [coupleId]: msgs.map((m) =>
          m.id === messageId ? { ...m, reactions: toggleEmoji(m.reactions, emoji) } : m,
        ),
      };
      AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });
  }

  function reactToHouseMessage(messageId: string, emoji: string) {
    setHouseMessages((prev) => {
      const updated = prev.map((m) =>
        m.id === messageId ? { ...m, reactions: toggleEmoji(m.reactions, emoji) } : m,
      );
      AsyncStorage.setItem(STORAGE_KEYS.HOUSE_CHAT, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Duo Connect mutators ──
  // All persist synchronously inside the functional updater so rapid, back-to-
  // back changes (e.g. several members answering in a row) never race.
  function persistDuo(next: DuoConnectState) {
    AsyncStorage.setItem(STORAGE_KEYS.DUO_CONNECT, JSON.stringify(next));
    return next;
  }

  function answerDuoConnect(instanceId: string, answer: DuoAnswer) {
    setDuoConnect((prev) => {
      const existing = prev.answers[instanceId] ?? [];
      // One answer per member — replace any previous answer from this member.
      const others = existing.filter((a) => a.member !== answer.member);
      return persistDuo({
        ...prev,
        answers: { ...prev.answers, [instanceId]: [...others, answer] },
      });
    });
  }

  function reactDuoConnect(instanceId: string, member: string, emoji: string) {
    setDuoConnect((prev) => {
      const existing = prev.reactions[instanceId] ?? [];
      const mine = existing.find((r) => r.member === member);
      // Tapping the same emoji removes it; a different one replaces it.
      const withoutMine = existing.filter((r) => r.member !== member);
      const next =
        mine && mine.emoji === emoji
          ? withoutMine
          : [...withoutMine, { member, emoji }];
      return persistDuo({
        ...prev,
        reactions: { ...prev.reactions, [instanceId]: next },
      });
    });
  }

  function commentDuoConnect(instanceId: string, member: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const comment: DuoComment = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
      member,
      text: trimmed,
      at: new Date().toISOString(),
    };
    setDuoConnect((prev) =>
      persistDuo({
        ...prev,
        comments: {
          ...prev.comments,
          [instanceId]: [...(prev.comments[instanceId] ?? []), comment],
        },
      }),
    );
  }

  function toggleDuoFavourite(instanceId: string) {
    setDuoConnect((prev) => {
      const has = prev.favourites.includes(instanceId);
      return persistDuo({
        ...prev,
        favourites: has
          ? prev.favourites.filter((id) => id !== instanceId)
          : [...prev.favourites, instanceId],
      });
    });
  }

  function sendDuoQuestion(input: {
    fromMember: string;
    toMember: string;
    type: DuoQuestionType;
    category: string;
    questionId?: string;
    customPrompt?: string;
  }) {
    const sent: SentDuoQuestion = {
      id: "sent-" + Date.now().toString() + Math.random().toString(36).slice(2, 7),
      fromMember: input.fromMember,
      toMember: input.toMember,
      type: input.type,
      category: input.category,
      questionId: input.questionId,
      customPrompt: input.customPrompt,
      createdAt: new Date().toISOString(),
    };
    setDuoConnect((prev) =>
      persistDuo({ ...prev, sent: [sent, ...prev.sent] }),
    );
  }

  function completeWeeklyChallenge(instanceId: string) {
    setDuoConnect((prev) => {
      if (prev.completedChallenges.includes(instanceId)) return prev;
      return persistDuo({
        ...prev,
        completedChallenges: [...prev.completedChallenges, instanceId],
      });
    });
  }

  function unmatch(coupleId: string) {
    const newMatches = matches.filter((id) => id !== coupleId);
    setMatches(newMatches);
    AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(newMatches));
  }

  function addToCircle(coupleId: string, category: CircleCategory) {
    const updated = {
      ...circles,
      [category]: circles[category].includes(coupleId)
        ? circles[category]
        : [...circles[category], coupleId],
    };
    setCircles(updated);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLES, JSON.stringify(updated));
  }

  function removeFromCircle(coupleId: string, category: CircleCategory) {
    const updated = {
      ...circles,
      [category]: circles[category].filter((id) => id !== coupleId),
    };
    setCircles(updated);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLES, JSON.stringify(updated));
  }

  function addBooking(booking: Booking) {
    const updated = [booking, ...bookings];
    setBookings(updated);
    AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(updated));
  }

  function cancelBooking(bookingId: string) {
    const updated = bookings.map((b) =>
      b.id === bookingId ? { ...b, status: "cancelled" as const } : b
    );
    setBookings(updated);
    AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(updated));
  }

  function markReviewed(bookingId: string) {
    const updated = bookings.map((b) =>
      b.id === bookingId
        ? { ...b, status: "completed" as const, reviewId: Date.now().toString() }
        : b
    );
    setBookings(updated);
    AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(updated));
  }

  /** Add media straight to Memory Lane (doesn't appear on the Posts grid). */
  function addMemory(entry: Omit<MemoryEntry, "id" | "timestamp">) {
    // Functional update so multi-select uploads in one batch don't clobber
    // each other's snapshots (same pattern as addPhoto).
    setMemories((prev) => {
      const updated: MemoryEntry[] = [
        ...prev,
        {
          ...entry,
          id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
        },
      ];
      AsyncStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(updated));
      return updated;
    });
  }

  function removeMemory(id: string) {
    setMemories((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(updated));
      return updated;
    });
  }

  /** Re-caption a direct Memory Lane upload. Empty caption clears it. */
  function updateMemoryCaption(id: string, caption: string) {
    setMemories((prev) => {
      const trimmed = caption.trim();
      const updated = prev.map((m) =>
        m.id === id ? { ...m, caption: trimmed || undefined } : m,
      );
      AsyncStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(updated));
      return updated;
    });
  }

  function addPhoto(media: GalleryPhotoInput, caption?: string, trim?: { start?: number; end?: number }) {
    const uri = media.uri;
    const record: GalleryPhoto = {
      uri,
      kind: media.kind ?? (looksLikeVideoUri(uri) ? "video" : "image"),
      width: media.width,
      height: media.height,
    };
    // Functional updates so several addPhoto calls in one batch (multi-select
    // publish) don't clobber each other's state snapshots.
    setPhotos((prev) => {
      const updated = [...prev, record];
      AsyncStorage.setItem(STORAGE_KEYS.PHOTOS, JSON.stringify(updated));
      return updated;
    });
    const trimmed = caption?.trim();
    if (trimmed) {
      setPhotoCaptions((prev) => {
        const updated = { ...prev, [uri]: trimmed };
        AsyncStorage.setItem(STORAGE_KEYS.PHOTO_CAPTIONS, JSON.stringify(updated));
        return updated;
      });
    }
    if (trim && (trim.start != null || trim.end != null)) {
      setPhotoTrims((prev) => {
        const updated = { ...prev, [uri]: trim };
        AsyncStorage.setItem(STORAGE_KEYS.PHOTO_TRIMS, JSON.stringify(updated));
        return updated;
      });
    }
  }

  function removePhoto(uri: string) {
    const updated = photos.filter((p) => p.uri !== uri);
    setPhotos(updated);
    AsyncStorage.setItem(STORAGE_KEYS.PHOTOS, JSON.stringify(updated));
    if (photoCaptions[uri]) {
      const { [uri]: _removed, ...rest } = photoCaptions;
      setPhotoCaptions(rest);
      AsyncStorage.setItem(STORAGE_KEYS.PHOTO_CAPTIONS, JSON.stringify(rest));
    }
    if (photoTrims[uri]) {
      const { [uri]: _removedTrim, ...restTrims } = photoTrims;
      setPhotoTrims(restTrims);
      AsyncStorage.setItem(STORAGE_KEYS.PHOTO_TRIMS, JSON.stringify(restTrims));
    }
  }

  /** Edit or clear the caption on a gallery photo. Empty string removes it. */
  function updatePhotoCaption(uri: string, caption: string) {
    const trimmed = caption.trim();
    setPhotoCaptions((prev) => {
      const next = { ...prev };
      if (trimmed) next[uri] = trimmed;
      else delete next[uri];
      AsyncStorage.setItem(STORAGE_KEYS.PHOTO_CAPTIONS, JSON.stringify(next));
      return next;
    });
  }

  function createCircleRoom(input: { name: string; type: CircleType; visibility: CircleVisibility }): string {
    if (!isPremium && circleRooms.length >= FREE_LIMITS.circles) {
      promptUpgrade({
        title: "Circle limit reached ✦",
        message: `Free members can be in up to ${FREE_LIMITS.circles} circles. Upgrade for unlimited circles.`,
      });
      return "";
    }
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    const selfName = formatProfileNames(profile?.name1, profile?.name2);
    const room: CircleRoom = {
      id,
      name: input.name,
      type: input.type,
      visibility: input.visibility,
      memberCount: 1,
      members: [{ id: "me", name: selfName }],
    };
    const updated = [room, ...circleRooms];
    setCircleRooms(updated);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_ROOMS, JSON.stringify(updated));

    const welcome: CircleMessage = {
      id: Date.now().toString(),
      text: `You created “${input.name}”. Invite couples and start the conversation! ✦`,
      senderId: "system",
      senderName: "DuoDate",
      timestamp: new Date().toISOString(),
    };
    const updatedMsgs = { ...circleMessages, [id]: [welcome] };
    setCircleMessages(updatedMsgs);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_MSGS, JSON.stringify(updatedMsgs));
    return id;
  }

  async function sendCircleMessage(
    circleId: string,
    payload: {
      text?: string;
      media?: { uri: string; kind: "image" | "video"; width?: number; height?: number };
      shared?: SharedContentPreview;
    },
  ) {
    const trimmed = payload.text?.trim();
    if (!trimmed && !payload.media && !payload.shared) return;
    const message: CircleMessage = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text: trimmed,
      media: payload.media,
      shared: payload.shared,
      senderId: "me",
      senderName: formatProfileNames(profile?.name1, profile?.name2),
      timestamp: new Date().toISOString(),
    };
    const current = circleMessagesRef.current;
    const updated = {
      ...current,
      [circleId]: [...(current[circleId] ?? []), message],
    };
    circleMessagesRef.current = updated;
    setCircleMessages(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_MSGS, JSON.stringify(updated)).catch(() => {});
  }

  function reactToCircleMessage(circleId: string, messageId: string, emoji: string) {
    const current = circleMessagesRef.current;
    const messages = current[circleId];
    if (!messages) return;
    const updated = {
      ...current,
      [circleId]: messages.map((message) =>
        message.id === messageId
          ? { ...message, reactions: toggleEmoji(message.reactions, emoji) }
          : message,
      ),
    };
    circleMessagesRef.current = updated;
    setCircleMessages(updated);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_MSGS, JSON.stringify(updated));
  }

  function joinCircle(circleId: string) {
    const target = suggestedCircles.find((c) => c.id === circleId);
    if (!target) return;

    // Private circles require an admin invite — never joinable from suggestions.
    if (target.visibility !== "public") {
      const remaining = suggestedCircles.filter((c) => c.id !== circleId);
      setSuggestedCircles(remaining);
      AsyncStorage.setItem(STORAGE_KEYS.SUGGESTED, JSON.stringify(remaining));
      return;
    }

    // Guard against double taps / stale state creating duplicate memberships.
    if (circleRooms.some((r) => r.id === circleId)) {
      const remaining = suggestedCircles.filter((c) => c.id !== circleId);
      setSuggestedCircles(remaining);
      AsyncStorage.setItem(STORAGE_KEYS.SUGGESTED, JSON.stringify(remaining));
      return;
    }

    if (!isPremium && circleRooms.length >= FREE_LIMITS.circles) {
      promptUpgrade({
        title: "Circle limit reached ✦",
        message: `Free members can be in up to ${FREE_LIMITS.circles} circles. Upgrade for unlimited circles.`,
      });
      return;
    }

    const selfName = formatProfileNames(profile?.name1, profile?.name2);
    const joined: CircleRoom = {
      ...target,
      memberCount: target.memberCount + 1,
      members: [{ id: "me", name: selfName }, ...(target.members ?? [])],
    };
    const updatedRooms = [joined, ...circleRooms];
    setCircleRooms(updatedRooms);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_ROOMS, JSON.stringify(updatedRooms));

    const remaining = suggestedCircles.filter((c) => c.id !== circleId);
    setSuggestedCircles(remaining);
    AsyncStorage.setItem(STORAGE_KEYS.SUGGESTED, JSON.stringify(remaining));

    if (!circleMessages[circleId]) {
      const welcome: CircleMessage = {
        id: Date.now().toString(),
        text: `You joined “${target.name}”. Say hello to the circle! ✦`,
        senderId: "system",
        senderName: "DuoDate",
        timestamp: new Date().toISOString(),
      };
      const updatedMsgs = { ...circleMessages, [circleId]: [welcome] };
      setCircleMessages(updatedMsgs);
      AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_MSGS, JSON.stringify(updatedMsgs));
    }
  }

  function leaveCircle(circleId: string) {
    if (!circleRooms.some((r) => r.id === circleId)) return;
    const updatedRooms = circleRooms.filter((r) => r.id !== circleId);
    setCircleRooms(updatedRooms);
    AsyncStorage.setItem(STORAGE_KEYS.CIRCLE_ROOMS, JSON.stringify(updatedRooms));
  }

  function addTravelPost(post: Omit<TravelPost, "id" | "timestamp">) {
    const memberNames = profile ? [profile.name1, profile.name2].map((name) => name.trim()).filter(Boolean) : [];
    const authorName = profile?.accountName?.trim() || memberNames.join(" & ") || "Your account";
    const newPost: TravelPost = {
      ...post,
      author: post.author ?? {
        accountId: "me",
        name: authorName,
        photo: profile?.profilePhoto,
      },
      social: post.social ?? { likes: 0, comments: 0, saves: 0, shares: 0 },
      id: nextLocalId(),
      timestamp: new Date().toISOString(),
    };
    const updated = [newPost, ...travelPosts];
    setTravelPosts(updated);
    AsyncStorage.setItem(STORAGE_KEYS.TRAVEL_POSTS, JSON.stringify(updated));
  }

  function removeTravelPost(id: string) {
    const updated = travelPosts.filter((p) => p.id !== id);
    setTravelPosts(updated);
    AsyncStorage.setItem(STORAGE_KEYS.TRAVEL_POSTS, JSON.stringify(updated));
  }

  function addUserPost(post: { caption: string; media: PostMediaItem; mediaItems?: PostMediaItem[]; mentions?: PostMention[]; location?: string }) {
    const items = post.mediaItems && post.mediaItems.length ? post.mediaItems : [post.media];
    const newPost: UserPost = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      caption: post.caption,
      media: items[0],
      mediaItems: items.length > 1 ? items : undefined,
      mentions: post.mentions && post.mentions.length ? post.mentions : undefined,
      location: post.location?.trim() ? post.location.trim() : undefined,
      timestamp: new Date().toISOString(),
    };
    const firstPost = userPosts.length === 0;
    const updated = [newPost, ...userPosts];
    setUserPosts(updated);
    AsyncStorage.setItem(STORAGE_KEYS.USER_POSTS, JSON.stringify(updated));
    bumpUsage((u) => ({ ...u, posts: u.posts + 1 }));
    if (firstPost) triggerInviteMilestone("first_post");
    // Server sync (best-effort): upload any device-local media, then create
    // the post so other accounts can see it. Local state is the offline cache.
    (async () => {
      try {
        const uploaded = await Promise.all(
          items.map(async (m) => {
            let url = m.uri;
            if (isLocalUri(url)) {
              const remote = await uploadMediaToServer(
                url,
                m.kind === "video" ? "video/mp4" : "image/jpeg",
              );
              if (!remote) throw new Error("upload failed");
              url = remote;
            }
            return {
              url,
              kind: m.kind === "video" ? ("video" as const) : ("image" as const),
              ...(m.width != null ? { width: m.width } : {}),
              ...(m.height != null ? { height: m.height } : {}),
              ...(m.trimStart != null ? { trimStart: m.trimStart } : {}),
              ...(m.trimEnd != null ? { trimEnd: m.trimEnd } : {}),
            };
          }),
        );
        const created = await createPost({
          caption: newPost.caption ?? "",
          ...(newPost.location ? { location: newPost.location } : {}),
          media: uploaded,
          mentions: (newPost.mentions ?? []).map((m) => ({ id: m.id, name: m.name })),
        });
        rememberServerId("post", newPost.id, created.id);
      } catch (_) {
        // Offline/local-session — the post stays device-local.
      }
    })();
  }

  function removeUserPost(id: string) {
    setUserPosts((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.USER_POSTS, JSON.stringify(updated));
      return updated;
    });
    const serverId = serverPostIdsRef.current[id];
    if (serverId) deletePostApi(serverId).catch(() => {});
    else pendingDeletedRef.current.add(id);
  }

  /** Edit or clear the caption on a feed/profile post. Empty string clears it. */
  function updateUserPostCaption(id: string, caption: string) {
    const trimmed = caption.trim();
    setUserPosts((prev) => {
      const updated = prev.map((p) =>
        p.id === id ? { ...p, caption: trimmed } : p,
      );
      AsyncStorage.setItem(STORAGE_KEYS.USER_POSTS, JSON.stringify(updated));
      return updated;
    });
  }

  function addStorySegment(media: { uri: string; kind: "image" | "video"; width?: number; height?: number }, caption?: string) {
    const trimmed = caption?.trim();
    const segment: StorySegment = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      media,
      ...(trimmed ? { caption: trimmed } : {}),
      timestamp: new Date().toISOString(),
    };
    // Functional updater keeps rapid successive adds race-safe.
    setMyStory((prev) => {
      // Keep only live (last 24h) segments; newest first.
      const live = prev.filter((s) => Date.now() - new Date(s.timestamp).getTime() < STORY_TTL_MS);
      const updated = [segment, ...live];
      AsyncStorage.setItem(STORAGE_KEYS.MY_STORY, JSON.stringify(updated));
      return updated;
    });
    bumpUsage((u) => ({ ...u, stories: u.stories + 1 }));
    // Server sync (best-effort): upload local media, then publish the story.
    (async () => {
      try {
        let url = media.uri;
        if (isLocalUri(url)) {
          const remote = await uploadMediaToServer(
            url,
            media.kind === "video" ? "video/mp4" : "image/jpeg",
          );
          if (!remote) throw new Error("upload failed");
          url = remote;
        }
        const created = await createStory({
          mediaUrl: url,
          mediaKind: media.kind,
          ...(media.width ? { mediaWidth: media.width } : {}),
          ...(media.height ? { mediaHeight: media.height } : {}),
          ...(trimmed ? { caption: trimmed } : {}),
        });
        rememberServerId("story", segment.id, created.id);
      } catch (_) {}
    })();
  }

  function addStoryCard(card: StoryCard, caption?: string) {
    const trimmed = caption?.trim();
    const segment: StorySegment = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      card,
      ...(trimmed ? { caption: trimmed } : {}),
      timestamp: new Date().toISOString(),
    };
    setMyStory((prev) => {
      const live = prev.filter((s) => Date.now() - new Date(s.timestamp).getTime() < STORY_TTL_MS);
      const updated = [segment, ...live];
      AsyncStorage.setItem(STORAGE_KEYS.MY_STORY, JSON.stringify(updated));
      return updated;
    });
    bumpUsage((u) => ({ ...u, stories: u.stories + 1 }));
    (async () => {
      try {
        const created = await createStory({
          card,
          ...(trimmed ? { caption: trimmed } : {}),
        });
        rememberServerId("story", segment.id, created.id);
      } catch (_) {}
    })();
  }

  function removeStorySegment(id: string) {
    setMyStory((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.MY_STORY, JSON.stringify(updated));
      return updated;
    });
    const serverId = serverStoryIdsRef.current[id];
    if (serverId) deleteStoryApi(serverId).catch(() => {});
    else pendingDeletedRef.current.add(id);
  }

  /** Append a snapshot of a comment I authored to my comment history. */
  function recordMyComment(ref: Omit<CommentRef, "savedAt">) {
    const entry: CommentRef = { ...ref, savedAt: new Date().toISOString() };
    setMyComments((prev) => {
      const updated = [entry, ...prev.filter((c) => c.id !== entry.id)];
      AsyncStorage.setItem(STORAGE_KEYS.MY_COMMENTS, JSON.stringify(updated));
      return updated;
    });
  }

  /** Like/unlike a comment; liked comments are kept as snapshots for history. */
  function toggleCommentLike(ref: CommentRef) {
    setLikedComments((prev) => {
      const exists = prev.some((c) => c.id === ref.id);
      const updated = exists
        ? prev.filter((c) => c.id !== ref.id)
        : [{ ...ref, savedAt: new Date().toISOString() }, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.LIKED_COMMENTS, JSON.stringify(updated));
      return updated;
    });
  }

  function isCommentLiked(id: string) {
    return likedComments.some((c) => c.id === id);
  }

  function addPostComment(
    postId: string,
    text: string,
    targetTitle?: string,
    source: CommentRef["source"] = "feed",
  ) {
    const author = formatProfileNames(profile?.name1, profile?.name2, "You & Partner");
    const comment: PostComment = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      postId,
      author,
      text,
      timestamp: new Date().toISOString(),
    };
    setPostComments((prev) => {
      const updated = { ...prev, [postId]: [...(prev[postId] ?? []), comment] };
      AsyncStorage.setItem(STORAGE_KEYS.POST_COMMENTS, JSON.stringify(updated));
      return updated;
    });
    recordMyComment({
      id: comment.id,
      author,
      text: comment.text,
      timestamp: comment.timestamp,
      source,
      targetId: postId,
      targetTitle: targetTitle ?? "a community post",
    });
    if (postId.startsWith(SERVER_POST_PREFIX)) {
      createPostComment(postId.slice(SERVER_POST_PREFIX.length), { text }).catch(() => {});
    }
  }

  /** Merge other accounts' comments on a server post into the local record. */
  async function loadServerComments(postId: string) {
    if (!postId.startsWith(SERVER_POST_PREFIX)) return;
    try {
      const { comments } = await getPostComments(postId.slice(SERVER_POST_PREFIX.length));
      setPostComments((prev) => {
        const existing = prev[postId] ?? [];
        const seenTexts = new Set(existing.map((c) => `${c.author}|${c.text}`));
        const incoming = comments
          .filter((c) => !seenTexts.has(`${c.authorName}|${c.text}`))
          .map((c) => ({
            id: `${SERVER_POST_PREFIX}${c.id}`,
            postId,
            author: c.authorName,
            text: c.text,
            timestamp: c.createdAt,
          }));
        if (!incoming.length) return prev;
        const merged = [...existing, ...incoming].sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
        );
        return { ...prev, [postId]: merged };
      });
    } catch (_) {}
  }

  /** Push a like/save/share for a server-backed feed post ("srv:<id>"). */
  function syncServerReaction(postId: string, kind: "like" | "save" | "share", active: boolean) {
    if (!postId.startsWith(SERVER_POST_PREFIX)) return;
    setPostReaction(postId.slice(SERVER_POST_PREFIX.length), { kind, active }).catch(() => {});
  }

  function togglePostLike(postId: string) {
    // Compute from current state BEFORE the updater so the server call
    // matches the local toggle (never read back out of an updater).
    const nowActive = !postLikes.includes(postId);
    setPostLikes((prev) => {
      const updated = prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [postId, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.POST_LIKES, JSON.stringify(updated));
      return updated;
    });
    syncServerReaction(postId, "like", nowActive);
  }

  function togglePostSave(postId: string) {
    const nowActive = !postSaves.includes(postId);
    setPostSaves((prev) => {
      const updated = prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [postId, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.POST_SAVES, JSON.stringify(updated));
      return updated;
    });
    syncServerReaction(postId, "save", nowActive);
  }

  function recordPostShare(postId: string) {
    setPostShares((prev) => {
      const updated = { ...prev, [postId]: (prev[postId] ?? 0) + 1 };
      AsyncStorage.setItem(STORAGE_KEYS.POST_SHARES, JSON.stringify(updated));
      return updated;
    });
    syncServerReaction(postId, "share", true);
  }

  // Track an external (native share sheet) share for growth analytics.
  function recordExternalShare(type: ShareContentType) {
    setShareStats((prev) => {
      const updated: ShareStats = {
        total: prev.total + 1,
        byType: { ...prev.byType, [type]: (prev.byType[type] ?? 0) + 1 },
      };
      AsyncStorage.setItem(STORAGE_KEYS.SHARE_STATS, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Bucket List ────────────────────────────────────────────────────
  function persistBucket(list: BucketListItem[]) {
    AsyncStorage.setItem(STORAGE_KEYS.BUCKET_LIST, JSON.stringify(list));
  }

  function addBucketItem(input: {
    title: string;
    description?: string;
    category: BucketCategory;
    targetDate?: string;
    location?: string;
    visibility?: Visibility;
  }) {
    setBucketList((prev) => {
      const item: BucketListItem = {
        id: nextLocalId(),
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        category: input.category,
        targetDate: input.targetDate || undefined,
        location: input.location?.trim() || undefined,
        completed: false,
        visibility: input.visibility ?? "public",
        order: prev.length ? Math.max(...prev.map((b) => b.order)) + 1 : 0,
        createdAt: new Date().toISOString(),
      };
      const updated = [...prev, item];
      persistBucket(updated);
      return updated;
    });
  }

  function updateBucketItem(
    id: string,
    patch: Partial<Pick<BucketListItem, "title" | "description" | "category" | "targetDate" | "location" | "visibility" | "notes">>,
  ) {
    setBucketList((prev) => {
      const updated = prev.map((b) => (b.id === id ? { ...b, ...patch } : b));
      persistBucket(updated);
      return updated;
    });
  }

  function deleteBucketItem(id: string) {
    setBucketList((prev) => {
      const updated = prev.filter((b) => b.id !== id);
      persistBucket(updated);
      return updated;
    });
  }

  function toggleBucketVisibility(id: string) {
    setBucketList((prev) => {
      const updated = prev.map((b) =>
        b.id === id ? { ...b, visibility: b.visibility === "public" ? "private" : "public" } : b,
      );
      persistBucket(updated as BucketListItem[]);
      return updated as BucketListItem[];
    });
  }

  function reorderBucketItem(id: string, direction: "up" | "down") {
    setBucketList((prev) => {
      const active = prev.filter((b) => !b.completed).sort((a, b) => a.order - b.order);
      const idx = active.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= active.length) return prev;
      const a = active[idx];
      const b = active[swapIdx];
      const updated = prev.map((it) => {
        if (it.id === a.id) return { ...it, order: b.order };
        if (it.id === b.id) return { ...it, order: a.order };
        return it;
      });
      persistBucket(updated);
      return updated;
    });
  }

  function completeBucketItem(id: string, opts?: { media?: BucketMedia[]; notes?: string }) {
    const existing = bucketList.find((b) => b.id === id);
    if (!existing || existing.completed) return;
    const completed: BucketListItem = {
      ...existing,
      completed: true,
      completedDate: new Date().toISOString(),
      media: opts?.media?.length ? opts.media : existing.media,
      notes: opts?.notes?.trim() || existing.notes,
    };
    setBucketList((prev) => {
      const updated = prev.map((b) => (b.id === id ? completed : b));
      persistBucket(updated);
      return updated;
    });
    addPassportEntry({
      name: completed.title,
      category: completed.category,
      dateCompleted: completed.completedDate,
      location: completed.location,
      media: completed.media,
      notes: completed.notes,
      source: "bucket",
      sourceId: completed.id,
    });
  }

  function reopenBucketItem(id: string) {
    setBucketList((prev) => {
      const updated = prev.map((b) =>
        b.id === id ? { ...b, completed: false, completedDate: undefined } : b,
      );
      persistBucket(updated);
      return updated;
    });
  }

  // ── DuoDate Passport ───────────────────────────────────────────────
  function persistPassport(list: PassportEntry[]) {
    AsyncStorage.setItem(STORAGE_KEYS.PASSPORT, JSON.stringify(list));
  }

  function addPassportEntry(input: {
    name: string;
    category: string;
    dateCompleted?: string;
    location?: string;
    media?: BucketMedia[];
    notes?: string;
    source: PassportSource;
    sourceId?: string;
    emoji?: string;
  }) {
    setPassport((prev) => {
      // Never duplicate a stamp for the same linked source (e.g. a bucket item).
      if (input.sourceId && prev.some((e) => e.sourceId === input.sourceId)) return prev;
      const entry: PassportEntry = {
        id: nextLocalId(),
        name: input.name.trim(),
        category: input.category,
        emoji: input.emoji ?? stampFor(input.name, input.category),
        dateCompleted: input.dateCompleted ?? new Date().toISOString(),
        location: input.location,
        media: input.media,
        notes: input.notes,
        hidden: false,
        source: input.source,
        sourceId: input.sourceId,
      };
      const updated = [entry, ...prev];
      persistPassport(updated);
      return updated;
    });
  }

  function updatePassportEntry(id: string, patch: Partial<Pick<PassportEntry, "notes" | "hidden" | "rating">>) {
    setPassport((prev) => {
      const updated = prev.map((e) => (e.id === id ? { ...e, ...patch } : e));
      persistPassport(updated);
      return updated;
    });
  }

  function togglePassportHidden(id: string) {
    setPassport((prev) => {
      const updated = prev.map((e) => (e.id === id ? { ...e, hidden: !e.hidden } : e));
      persistPassport(updated);
      return updated;
    });
  }

  function removePassportEntry(id: string) {
    setPassport((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      persistPassport(updated);
      return updated;
    });
  }

  // ── Ask the Community ──────────────────────────────────────────────
  function persistCommunity(list: CommunityQuestion[]) {
    AsyncStorage.setItem(STORAGE_KEYS.COMMUNITY, JSON.stringify(list));
  }

  function communityMeAuthor(): CommunityAuthor {
    const name =
      profile?.accountName?.trim() ||
      formatProfileNames(profile?.name1, profile?.name2);
    return {
      id: "me",
      name,
      accountType: profile?.accountType,
      verified: !!(profile?.email1 && profile?.dob1),
      business: profile?.accountType === "business",
    };
  }

  function askQuestion(input: { category: CommunityCategory; title: string; body?: string }) {
    setCommunityQuestions((prev) => {
      const q: CommunityQuestion = {
        id: nextLocalId(),
        author: communityMeAuthor(),
        category: input.category,
        title: input.title.trim(),
        body: input.body?.trim() || undefined,
        timestamp: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
        likes: 0,
        likedByMe: false,
        followedByMe: true,
        savedByMe: false,
        reported: false,
        replies: [],
      };
      const updated = [q, ...prev];
      persistCommunity(updated);
      return updated;
    });
  }

  function replyToQuestion(qId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setCommunityQuestions((prev) => {
      const updated = prev.map((q) => {
        if (q.id !== qId) return q;
        const reply: CommunityReply = {
          id: nextLocalId(),
          author: communityMeAuthor(),
          text: trimmed,
          timestamp: new Date().toISOString(),
          likes: 0,
          likedByMe: false,
        };
        return { ...q, lastActivity: new Date().toISOString(), replies: [...q.replies, reply] };
      });
      persistCommunity(updated);
      return updated;
    });
  }

  function toggleQuestionLike(qId: string) {
    setCommunityQuestions((prev) => {
      const updated = prev.map((q) =>
        q.id === qId
          ? { ...q, likedByMe: !q.likedByMe, likes: q.likes + (q.likedByMe ? -1 : 1) }
          : q,
      );
      persistCommunity(updated);
      return updated;
    });
  }

  function toggleReplyLike(qId: string, replyId: string) {
    setCommunityQuestions((prev) => {
      const updated = prev.map((q) => {
        if (q.id !== qId) return q;
        return {
          ...q,
          replies: q.replies.map((r) =>
            r.id === replyId
              ? { ...r, likedByMe: !r.likedByMe, likes: r.likes + (r.likedByMe ? -1 : 1) }
              : r,
          ),
        };
      });
      persistCommunity(updated);
      return updated;
    });
  }

  function toggleFollowQuestion(qId: string) {
    setCommunityQuestions((prev) => {
      const updated = prev.map((q) => (q.id === qId ? { ...q, followedByMe: !q.followedByMe } : q));
      persistCommunity(updated);
      return updated;
    });
  }

  function toggleSaveQuestion(qId: string) {
    setCommunityQuestions((prev) => {
      const updated = prev.map((q) => (q.id === qId ? { ...q, savedByMe: !q.savedByMe } : q));
      persistCommunity(updated);
      return updated;
    });
  }

  function reportQuestion(qId: string) {
    setCommunityQuestions((prev) => {
      const updated = prev.map((q) => (q.id === qId ? { ...q, reported: true } : q));
      persistCommunity(updated);
      return updated;
    });
  }

  // ── Weekly Challenges ──────────────────────────────────────────────
  function challengeMeAuthor(): ChallengeAuthor {
    const name =
      profile?.accountName?.trim() ||
      formatProfileNames(profile?.name1, profile?.name2);
    return {
      id: "me",
      name,
      accountType: profile?.accountType,
      verified: !!(profile?.email1 && profile?.dob1),
    };
  }

  function persistChallengeCompletions(list: ChallengeCompletion[]) {
    AsyncStorage.setItem(STORAGE_KEYS.CHALLENGE_COMPLETIONS, JSON.stringify(list));
  }

  function joinChallenge(challengeId: string) {
    setJoinedChallenges((prev) => {
      if (prev.includes(challengeId)) return prev;
      const updated = [...prev, challengeId];
      AsyncStorage.setItem(STORAGE_KEYS.CHALLENGE_JOINED, JSON.stringify(updated));
      return updated;
    });
  }

  function leaveChallenge(challengeId: string) {
    setJoinedChallenges((prev) => {
      const updated = prev.filter((c) => c !== challengeId);
      AsyncStorage.setItem(STORAGE_KEYS.CHALLENGE_JOINED, JSON.stringify(updated));
      return updated;
    });
  }

  function completeChallenge(
    challenge: WeeklyChallenge,
    opts?: { caption?: string; media?: BucketMedia[]; shareToFeed?: boolean; shareToStory?: boolean },
  ) {
    const media = opts?.media?.length ? opts.media : undefined;
    const completion: ChallengeCompletion = {
      id: nextLocalId(),
      challengeId: challenge.id,
      author: challengeMeAuthor(),
      caption: opts?.caption?.trim() || undefined,
      media,
      timestamp: new Date().toISOString(),
      likes: 0,
      likedByMe: false,
      comments: [],
    };
    setChallengeCompletions((prev) => {
      const updated = [completion, ...prev];
      persistChallengeCompletions(updated);
      return updated;
    });
    // Completed challenges contribute towards the DuoDate Passport.
    addPassportEntry({
      name: challenge.title,
      category: challenge.category,
      media,
      notes: opts?.caption?.trim() || undefined,
      source: "event",
      sourceId: challenge.id,
      emoji: challenge.emoji,
    });
    if (media && opts?.shareToFeed) {
      addUserPost({
        caption: `${challenge.emoji} Weekly Challenge: ${challenge.title}${opts.caption?.trim() ? ` — ${opts.caption.trim()}` : ""}`,
        media: media[0],
        mediaItems: media,
      });
    }
    if (media && opts?.shareToStory) {
      addStorySegment(media[0], `Challenge done: ${challenge.title}`);
    }
  }

  function toggleChallengeLike(completionId: string) {
    setChallengeCompletions((prev) => {
      const updated = prev.map((c) =>
        c.id === completionId
          ? { ...c, likedByMe: !c.likedByMe, likes: c.likes + (c.likedByMe ? -1 : 1) }
          : c,
      );
      persistChallengeCompletions(updated);
      return updated;
    });
  }

  function commentOnChallenge(completionId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setChallengeCompletions((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== completionId) return c;
        const comment: ChallengeComment = {
          id: nextLocalId(),
          author: challengeMeAuthor(),
          text: trimmed,
          timestamp: new Date().toISOString(),
        };
        return { ...c, comments: [...c.comments, comment] };
      });
      persistChallengeCompletions(updated);
      return updated;
    });
  }

  // ── DuoDate Personal Calendar ─────────────────────────────────────
  function calendarEventsStorageKey(): string | null {
    const owner = (userId ?? "").trim();
    return owner ? `${STORAGE_KEYS.CALENDAR_EVENTS}:${encodeURIComponent(owner)}` : null;
  }

  function persistCalendarEvents(list: CalendarEvent[]) {
    const storageKey = calendarEventsStorageKey();
    if (storageKey) AsyncStorage.setItem(storageKey, JSON.stringify(list));
  }

  function normalizeCalendarEventInput(input: CalendarEventInput): CalendarEventInput | null {
    const title = input.title.trim();
    const date = input.date.trim();
    if (!title || !isValidIsoCalendarDate(date)) return null;
    const time = input.time?.trim();
    if (time && !isValidCalendarTime(time)) return null;
    return {
      title,
      date,
      time: time || undefined,
      location: input.location?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
    };
  }

  function addCalendarEvent(input: CalendarEventInput) {
    if (!calendarEventsStorageKey()) return;
    const normalized = normalizeCalendarEventInput(input);
    if (!normalized) return;
    const now = new Date().toISOString();
    const event: CalendarEvent = {
      id: nextLocalId(),
      ...normalized,
      source: "personal",
      createdAt: now,
      updatedAt: now,
    };
    setCalendarEvents((prev) => {
      const updated = [...prev, event];
      persistCalendarEvents(updated);
      return updated;
    });
  }

  function updateCalendarEvent(id: string, patch: CalendarEventInput) {
    if (!calendarEventsStorageKey()) return;
    const normalized = normalizeCalendarEventInput(patch);
    if (!normalized) return;
    setCalendarEvents((prev) => {
      const updated = prev.map((event) =>
        event.id === id
          ? { ...event, ...normalized, source: "personal" as const, updatedAt: new Date().toISOString() }
          : event,
      );
      persistCalendarEvents(updated);
      return updated;
    });
  }

  function deleteCalendarEvent(id: string) {
    if (!calendarEventsStorageKey()) return;
    setCalendarEvents((prev) => {
      const updated = prev.filter((event) => event.id !== id);
      persistCalendarEvents(updated);
      return updated;
    });
  }

  // ── Nearby Activity ────────────────────────────────────────────────
  function persistNearby(list: NearbyActivity[]) {
    AsyncStorage.setItem(STORAGE_KEYS.NEARBY, JSON.stringify(list));
  }

  function setNearbyVisibility(v: NearbyVisibility) {
    setNearbyVisibilityState(v);
    AsyncStorage.setItem(STORAGE_KEYS.NEARBY_VISIBILITY, JSON.stringify(v));
  }

  function setMatchingEnabled(v: boolean) {
    // Settings presents this gate too, but the shared setter enforces it so
    // future matching controls cannot silently bypass Premium.
    if (!v && matchingEnabled && !isPremium) {
      promptUpgrade({
        title: "Turn off matching ✦",
        message:
          "Pausing matching is a DuoDate Premium feature. Upgrade to hide yourself from discovery and switch matching off whenever you like.",
      });
      return;
    }
    setMatchingEnabledState(v);
    AsyncStorage.setItem(STORAGE_KEYS.MATCHING_ENABLED, JSON.stringify(v));
  }

  function setProfileViewHistoryEnabled(v: boolean) {
    setProfileViewHistoryEnabledState(v);
    AsyncStorage.setItem(STORAGE_KEYS.PROFILE_VIEW_HISTORY, JSON.stringify(v));
  }

  function toggleNearbyLike(id: string) {
    setNearbyActivity((prev) => {
      const updated = prev.map((a) =>
        a.id === id ? { ...a, likedByMe: !a.likedByMe, likes: a.likes + (a.likedByMe ? -1 : 1) } : a,
      );
      persistNearby(updated);
      return updated;
    });
  }

  function toggleNearbySave(id: string) {
    setNearbyActivity((prev) => {
      const updated = prev.map((a) => (a.id === id ? { ...a, savedByMe: !a.savedByMe } : a));
      persistNearby(updated);
      return updated;
    });
  }

  function commentOnNearby(id: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setNearbyActivity((prev) => {
      const updated = prev.map((a) => {
        if (a.id !== id) return a;
        const comment: NearbyComment = {
          id: nextLocalId(),
          author: { id: "me", name: challengeMeAuthor().name, accountType: profile?.accountType },
          text: trimmed,
          timestamp: new Date().toISOString(),
        };
        return { ...a, comments: [...a.comments, comment] };
      });
      persistNearby(updated);
      return updated;
    });
  }

  // ── Who's Free This Weekend ────────────────────────────────────────
  function persistWeekend(list: WeekendAvailability[]) {
    AsyncStorage.setItem(STORAGE_KEYS.WEEKEND, JSON.stringify(list));
  }

  function setMyAvailability(input: {
    days: WeekendDay[];
    slots: TimeSlot[];
    activities: WeekendActivity[];
    note?: string;
    visibility: AvailabilityVisibility;
  }) {
    const weekendOf = currentWeekendOf();
    const mine: WeekendAvailability = {
      id: myWeekendAvailability?.id ?? nextLocalId(),
      actor: {
        id: "me",
        name: challengeMeAuthor().name,
        accountType: profile?.accountType,
        verified: !!(profile?.email1 && profile?.dob1),
        distanceKm: 0,
        interests: profile?.interests,
      },
      weekendOf,
      days: input.days,
      slots: input.slots,
      activities: input.activities,
      note: input.note?.trim() || undefined,
      visibility: input.visibility,
      createdAt: new Date().toISOString(),
    };
    setMyWeekendAvailability(mine);
    AsyncStorage.setItem(STORAGE_KEYS.MY_WEEKEND, JSON.stringify(mine));
  }

  function clearMyAvailability() {
    setMyWeekendAvailability(null);
    AsyncStorage.removeItem(STORAGE_KEYS.MY_WEEKEND);
  }

  /** Signal "we're free" (on specific days) toward another duo. */
  function sendWeekendFree(actorId: string, days: WeekendDay[]) {
    setWeekendFreeSent((prev) => {
      const next = { ...prev, [actorId]: { weekendOf: currentWeekendOf(), days } };
      AsyncStorage.setItem(STORAGE_KEYS.WEEKEND_FREE_SENT, JSON.stringify(next));
      return next;
    });
  }

  /** Remove an incoming "we're free" signal (e.g. after responding). */
  function dismissWeekendFree(id: string) {
    setWeekendFreeReceived((prev) => {
      const next = prev.filter((w) => w.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.WEEKEND_FREE_RECEIVED, JSON.stringify(next));
      return next;
    });
  }

  // ── Local Recommendations ──────────────────────────────────────────
  function recommendMeAuthor(): Recommendation["author"] {
    return {
      id: "me",
      name: challengeMeAuthor().name,
      accountType: profile?.accountType,
      verified: !!(profile?.email1 && profile?.dob1),
      business: profile?.accountType === "business",
    };
  }

  function persistRecommendations(list: Recommendation[]) {
    AsyncStorage.setItem(STORAGE_KEYS.RECOMMENDATIONS, JSON.stringify(list));
  }

  function addRecommendation(input: {
    venueName: string;
    category: RecommendCategory;
    location: string;
    description: string;
    media?: BucketMedia[];
    priceRange?: PriceRange;
    suitableFor: SuitableFor[];
    tags?: RecommendTags;
  }) {
    setRecommendations((prev) => {
      const isBiz = profile?.accountType === "business";
      const rec: Recommendation = {
        id: nextLocalId(),
        author: recommendMeAuthor(),
        sponsored: isBiz,
        venueName: input.venueName.trim(),
        category: input.category,
        location: input.location.trim(),
        description: input.description.trim(),
        media: input.media?.length ? input.media : undefined,
        priceRange: input.priceRange,
        suitableFor: input.suitableFor,
        tags: input.tags ?? {},
        likes: 0,
        likedByMe: false,
        saves: 0,
        savedByMe: false,
        followingAuthor: false,
        comments: [],
        createdAt: new Date().toISOString(),
      };
      const updated = [rec, ...prev];
      persistRecommendations(updated);
      return updated;
    });
  }

  function updateRecommendation(
    id: string,
    patch: {
      venueName: string;
      category: RecommendCategory;
      location: string;
      description: string;
      media?: BucketMedia[];
      priceRange?: PriceRange;
      suitableFor: SuitableFor[];
      tags?: RecommendTags;
    },
  ) {
    setRecommendations((prev) => {
      const updated = prev.map((r) =>
        r.id === id && r.author.id === "me"
          ? {
              ...r,
              venueName: patch.venueName.trim(),
              category: patch.category,
              location: patch.location.trim(),
              description: patch.description.trim(),
              media: patch.media?.length ? patch.media : undefined,
              priceRange: patch.priceRange,
              suitableFor: patch.suitableFor,
              tags: patch.tags ?? {},
            }
          : r,
      );
      persistRecommendations(updated);
      return updated;
    });
  }

  function toggleRecommendationLike(id: string) {
    setRecommendations((prev) => {
      const updated = prev.map((r) =>
        r.id === id ? { ...r, likedByMe: !r.likedByMe, likes: r.likes + (r.likedByMe ? -1 : 1) } : r,
      );
      persistRecommendations(updated);
      return updated;
    });
  }

  function toggleRecommendationSave(id: string) {
    setRecommendations((prev) => {
      const updated = prev.map((r) =>
        r.id === id ? { ...r, savedByMe: !r.savedByMe, saves: r.saves + (r.savedByMe ? -1 : 1) } : r,
      );
      persistRecommendations(updated);
      return updated;
    });
  }

  function toggleRecommendationFollow(id: string) {
    setRecommendations((prev) => {
      const updated = prev.map((r) => (r.id === id ? { ...r, followingAuthor: !r.followingAuthor } : r));
      persistRecommendations(updated);
      return updated;
    });
  }

  function commentOnRecommendation(id: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const target = recommendations.find((r) => r.id === id);
    const comment: RecommendComment = {
      id: nextLocalId(),
      author: recommendMeAuthor(),
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setRecommendations((prev) => {
      const updated = prev.map((r) =>
        r.id === id ? { ...r, comments: [...r.comments, comment] } : r,
      );
      persistRecommendations(updated);
      return updated;
    });
    recordMyComment({
      id: comment.id,
      author: comment.author.name,
      text: comment.text,
      timestamp: comment.timestamp,
      source: "recommendation",
      targetId: id,
      targetTitle: target?.venueName ?? "a recommendation",
    });
  }

  function recommendationToBucketList(id: string) {
    const rec = recommendations.find((r) => r.id === id);
    if (!rec) return;
    addBucketItem({
      title: `Visit ${rec.venueName}`,
      description: rec.description,
      category: "Other",
      location: rec.location,
      visibility: "public",
    });
  }

  // ── Follow system ──────────────────────────────────────────────────
  function isFollowing(coupleId: string): boolean {
    return following.includes(coupleId);
  }

  function followCouple(coupleId: string) {
    setFollowing((prev) => {
      if (prev.includes(coupleId)) return prev;
      return [...prev, coupleId];
    });
    createFollow({ toId: coupleId }).catch(() => {});
  }

  function unfollowCouple(coupleId: string) {
    setFollowing((prev) => prev.filter((id) => id !== coupleId));
    deleteFollow(coupleId).catch(() => {});
  }

  function removeFollower(coupleId: string) {
    setRemovedFollowers((prev) => {
      if (prev.includes(coupleId)) return prev;
      const updated = [...prev, coupleId];
      AsyncStorage.setItem(STORAGE_KEYS.REMOVED_FOLLOWERS, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Vibe system ────────────────────────────────────────────────────
  function sendVibe(coupleId: string, vibeId: string) {
    // Re-sending to a duo you've already vibed just swaps the vibe — free.
    // A vibe to a *new* duo counts against the free daily allowance.
    const alreadyVibed = sentVibes.some((v) => v.coupleId === coupleId);
    if (!isPremium && !alreadyVibed) {
      const rolled = rollUsage(usageRef.current);
      if (rolled.vibes >= FREE_LIMITS.vibesPerDay) {
        if (rolled !== usageRef.current) commitUsage(rolled);
        promptUpgrade({
          title: "Out of Vibes for today ✦",
          message: `Free members can send ${FREE_LIMITS.vibesPerDay} vibe a day. Upgrade for unlimited vibes.`,
        });
        return;
      }
    }
    const vibe: SentVibe = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      coupleId,
      vibeId,
      timestamp: new Date().toISOString(),
    };
    setSentVibes((prev) => {
      // One active vibe per duo — replace any existing one.
      const updated = [vibe, ...prev.filter((v) => v.coupleId !== coupleId)];
      AsyncStorage.setItem(STORAGE_KEYS.SENT_VIBES, JSON.stringify(updated));
      return updated;
    });
    if (!isPremium && !alreadyVibed) {
      bumpUsage((u) => ({ ...u, vibes: u.vibes + 1 }));
    }
    if (!isMockId(coupleId)) {
      sendVibeApi({ toId: coupleId, vibeId }).catch(() => {});
    }
  }

  // ── Boost / Spotlight (premium) ─────────────────────────────────────
  function activateBoost() {
    if (!isPremium) {
      promptUpgrade({
        title: "Boost is Premium ✦",
        message: "Upgrade to spotlight your profile at the top of Discover & Nearby for 30 minutes.",
      });
      return;
    }
    const until = Date.now() + 30 * 60 * 1000;
    setBoostUntil(until);
    AsyncStorage.setItem(STORAGE_KEYS.BOOST, JSON.stringify(until));
  }

  function hasVibed(coupleId: string) {
    return sentVibes.some((v) => v.coupleId === coupleId);
  }

  function removeVibe(coupleId: string) {
    setSentVibes((prev) => {
      const updated = prev.filter((v) => v.coupleId !== coupleId);
      AsyncStorage.setItem(STORAGE_KEYS.SENT_VIBES, JSON.stringify(updated));
      return updated;
    });
    if (!isMockId(coupleId)) removeVibeApi(coupleId).catch(() => {});
  }

  // ── Travel / matching / business profile (persisted via PROFILE) ────
  function setTravelMode(travel: TravelMode) {
    updateProfile({ travel });
  }

  function setMatchingInterests(interests: string[]) {
    updateProfile({ matchingInterests: interests });
  }

  function updateBusinessProfile(business: BusinessProfile) {
    updateProfile({ business });
  }

  // ── Business Hub ───────────────────────────────────────────────────
  function addBusinessPost(input: {
    type: BusinessPostType;
    title: string;
    body: string;
    image?: string;
    video?: string;
    mediaItems?: { uri: string; kind: "image" | "video"; width?: number; height?: number }[];
    onProfile?: boolean;
    product?: BusinessProductShowcase;
    poll?: BusinessPollOption[];
    offer?: { code?: string; validUntil?: string };
    collab?: { lookingFor: string; budget?: string; collabType?: string };
    swap?: { offering: string; seeking: string; terms?: string };
  }) {
    if (!canPublishBusiness) return;
    const post: BusinessPost = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      businessId: "me",
      type: input.type,
      title: input.title,
      body: input.body,
      image: input.image,
      video: input.video,
      mediaItems: input.mediaItems && input.mediaItems.length ? input.mediaItems : undefined,
      gradient: ["#4C29B3", "#34659E"],
      timestamp: new Date().toISOString(),
      likes: 0,
      comments: 0,
      shares: 0,
      product: input.product,
      poll: input.poll,
      offer: input.offer,
      collab: input.collab,
      swap: input.swap,
      onProfile: input.onProfile,
    };
    setBusinessPosts((prev) => {
      const updated = [post, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_POSTS, JSON.stringify(updated));
      return updated;
    });
  }

  function updateBusinessPost(
    postId: string,
    input: {
      type: BusinessPostType;
      title: string;
      body: string;
      image?: string;
      video?: string;
      mediaItems?: { uri: string; kind: "image" | "video"; width?: number; height?: number }[];
      onProfile?: boolean;
      product?: BusinessProductShowcase;
      poll?: BusinessPollOption[];
      offer?: { code?: string; validUntil?: string };
      collab?: { lookingFor: string; budget?: string; collabType?: string };
      swap?: { offering: string; seeking: string; terms?: string };
    },
  ) {
    if (!canPublishBusiness) return;
    setBusinessPosts((prev) => {
      const updated = prev.map((p) =>
        p.id === postId && p.businessId === "me"
          ? {
              ...p,
              type: input.type,
              title: input.title,
              body: input.body,
              image: input.image,
              video: input.video,
              mediaItems: input.mediaItems && input.mediaItems.length ? input.mediaItems : undefined,
              product: input.product,
              poll: input.poll,
              offer: input.offer,
              collab: input.collab,
              swap: input.swap,
              onProfile: input.onProfile,
            }
          : p,
      );
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_POSTS, JSON.stringify(updated));
      return updated;
    });
  }

  function deleteBusinessPost(postId: string) {
    setBusinessPosts((prev) => {
      const target = prev.find((p) => p.id === postId && p.businessId === "me");
      if (!target) return prev;
      const updated = prev.filter((p) => p.id !== postId);
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_POSTS, JSON.stringify(updated));
      return updated;
    });
    // Clean up any local state keyed to this post so we don't leave orphans.
    setLikedBusinessPosts((prev) => {
      if (!prev.includes(postId)) return prev;
      const updated = prev.filter((id) => id !== postId);
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_LIKES, JSON.stringify(updated));
      return updated;
    });
    setSavedBusinessPosts((prev) => {
      if (!prev.includes(postId)) return prev;
      const updated = prev.filter((id) => id !== postId);
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_SAVES, JSON.stringify(updated));
      return updated;
    });
    setBusinessComments((prev) => {
      if (!(postId in prev)) return prev;
      const { [postId]: _removed, ...rest } = prev;
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_COMMENTS, JSON.stringify(rest));
      return rest;
    });
    setBusinessPollVotes((prev) => {
      if (!(postId in prev)) return prev;
      const { [postId]: _removed, ...rest } = prev;
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_POLL_VOTES, JSON.stringify(rest));
      return rest;
    });
  }

  // Poll voting is an interaction (like likes/comments) — not gated on account
  // type. One vote per post; the bump is reflected on the post's option count.
  function voteBusinessPoll(postId: string, optionId: string) {
    if (businessPollVotes[postId]) return; // one vote per duo
    setBusinessPollVotes((prev) => {
      const updated = { ...prev, [postId]: optionId };
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_POLL_VOTES, JSON.stringify(updated));
      return updated;
    });
    setBusinessPosts((prev) => {
      const updated = prev.map((p) =>
        p.id === postId && p.poll
          ? { ...p, poll: p.poll.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)) }
          : p,
      );
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_POSTS, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Collaboration Marketplace ──────────────────────────────────────
  function addCollabOpportunity(input: {
    title: string;
    description: string;
    collabType: CollabType;
    industry: string;
    location: string;
    budget?: string;
  }) {
    if (!canPublishBusiness) return;
    const collab: CollabOpportunity = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      businessId: "me",
      title: input.title,
      description: input.description,
      collabType: input.collabType,
      industry: input.industry,
      location: input.location,
      budget: input.budget,
      timestamp: new Date().toISOString(),
      interested: 0,
    };
    setCollabOpportunities((prev) => {
      const updated = [collab, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_COLLABS, JSON.stringify(updated));
      return updated;
    });
  }

  // Expressing interest in a collaboration is a connect action — any business.
  function toggleCollabInterest(collabId: string) {
    if (!isBusiness) return;
    setCollabInterests((prev) => {
      const has = prev.includes(collabId);
      const updated = has ? prev.filter((id) => id !== collabId) : [...prev, collabId];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_COLLAB_INTERESTS, JSON.stringify(updated));
      return updated;
    });
    // Reflect the change on the seeded interest counter so the UI feels alive.
    setCollabOpportunities((prev) => {
      const has = collabInterests.includes(collabId);
      const updated = prev.map((co) =>
        co.id === collabId ? { ...co, interested: Math.max(0, co.interested + (has ? -1 : 1)) } : co,
      );
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_COLLABS, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Business Matching ──────────────────────────────────────────────
  // Returns true when a mutual "Business Match" is created (messaging unlocks).
  function swipeBusiness(businessId: string, direction: "interested" | "skip"): boolean {
    if (!isBusiness) return false;
    setBusinessSwipes((prev) => {
      const updated = { ...prev, [businessId]: direction };
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_SWIPES, JSON.stringify(updated));
      return updated;
    });
    if (direction !== "interested") return false;
    // Demo match feel — most "interested" swipes are reciprocated.
    const isMatch = Math.random() < 0.7;
    if (isMatch && !businessMatches.includes(businessId)) {
      setBusinessMatches((prev) => {
        const updated = [...prev, businessId];
        AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_MATCHES, JSON.stringify(updated));
        return updated;
      });
      if (!conversations[businessId]) {
        const sys: MessageItem = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
          text: "It's a Business Match! Start the conversation to explore working together.",
          senderId: "system",
          timestamp: new Date().toISOString(),
        };
        const updatedConvos = { ...conversations, [businessId]: [sys] };
        setConversations(updatedConvos);
        AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(updatedConvos));
      }
    }
    return isMatch;
  }

  // ── DuoDate Deals ──────────────────────────────────────────────────
  function createBusinessDeal(input: {
    title: string;
    description: string;
    code?: string;
    durationDays: number;
  }) {
    if (!canPublishBusiness) return;
    const now = Date.now();
    const deal: BusinessDeal = {
      id: now.toString() + Math.random().toString(36).substr(2, 5),
      businessId: "me",
      title: input.title,
      description: input.description,
      code: input.code?.trim() || undefined,
      expiresAt: new Date(now + Math.max(1, input.durationDays) * 24 * 3600 * 1000).toISOString(),
      timestamp: new Date(now).toISOString(),
      claimed: 0,
    };
    setBusinessDeals((prev) => {
      const updated = [deal, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_DEALS, JSON.stringify(updated));
      return updated;
    });
  }

  // Claiming a deal is open to all hub viewers (it's a lead for the business).
  function claimDeal(dealId: string) {
    if (claimedDeals.includes(dealId)) return;
    setClaimedDeals((prev) => {
      const updated = [...prev, dealId];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_DEAL_CLAIMS, JSON.stringify(updated));
      return updated;
    });
    setBusinessDeals((prev) => {
      const updated = prev.map((d) => (d.id === dealId ? { ...d, claimed: d.claimed + 1 } : d));
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_DEALS, JSON.stringify(updated));
      return updated;
    });
  }

  function toggleBusinessLike(postId: string) {
    setLikedBusinessPosts((prev) => {
      const updated = prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_LIKES, JSON.stringify(updated));
      return updated;
    });
  }

  function toggleBusinessSave(postId: string) {
    setSavedBusinessPosts((prev) => {
      const updated = prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId];
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_SAVES, JSON.stringify(updated));
      return updated;
    });
  }

  function requestBusinessConnection(businessId: string) {
    if (!isBusiness) return;
    setBusinessConnections((prev) => {
      if (prev[businessId]) return prev;
      const updated = { ...prev, [businessId]: "pending" as const };
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_CONNECTIONS, JSON.stringify(updated));
      return updated;
    });
  }

  function addBusinessComment(postId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const author = formatProfileNames(profile?.name1, profile?.name2, "You & Partner");
    const target = businessPosts.find((p) => p.id === postId);
    const comment: BusinessComment = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setBusinessComments((prev) => {
      const updated = { ...prev, [postId]: [...(prev[postId] ?? []), comment] };
      AsyncStorage.setItem(STORAGE_KEYS.BUSINESS_COMMENTS, JSON.stringify(updated));
      return updated;
    });
    recordMyComment({
      id: comment.id,
      author,
      text: comment.text,
      timestamp: comment.timestamp,
      source: "business",
      targetId: postId,
      targetTitle: target?.title ?? "a business post",
    });
  }

  // ── Ask the Community (peer Q&A) ────────────────────────────────────
  // The signed-in business's display identity, used when they ask or answer.
  function myCommunityAuthor(): { authorId: string; authorName: string; authorEmoji?: string } {
    const name = profile?.business?.name || profile?.accountName || "You";
    const logo = profile?.business?.logo;
    const isUri = !!logo && /^(file|https?|data|content|assets-library|ph):/.test(logo);
    return {
      authorId: "me",
      authorName: name,
      authorEmoji: logo && !isUri ? logo : "💼",
    };
  }

  function persistBusinessCommunityQuestions(list: BizCommunityQuestion[]) {
    AsyncStorage.setItem(STORAGE_KEYS.BIZ_COMMUNITY_QUESTIONS, JSON.stringify(list));
  }

  function askBusinessCommunityQuestion(input: { title: string; body: string; topic: BizCommunityTopic; shareToFeed?: boolean }) {
    const title = input.title.trim();
    const body = input.body.trim();
    if (!title || !isBusiness) return;
    const author = myCommunityAuthor();
    const question: BizCommunityQuestion = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      ...author,
      industry: profile?.business?.industry,
      topic: input.topic,
      title,
      body,
      timestamp: new Date().toISOString(),
      upvotes: 0,
      answers: [],
      // Business Hub questions only reach the main Feed when the author opts in.
      sharedToFeed: !!input.shareToFeed,
    };
    setBusinessCommunityQuestions((prev) => {
      const updated = [question, ...prev];
      persistBusinessCommunityQuestions(updated);
      return updated;
    });
  }

  function answerBusinessCommunityQuestion(questionId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed || !isBusiness) return;
    const author = myCommunityAuthor();
    const answer: BizCommunityAnswer = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      ...author,
      body: trimmed,
      timestamp: new Date().toISOString(),
      upvotes: 0,
    };
    setBusinessCommunityQuestions((prev) => {
      const updated = prev.map((q) =>
        q.id === questionId ? { ...q, answers: [...q.answers, answer] } : q,
      );
      persistBusinessCommunityQuestions(updated);
      return updated;
    });
  }

  // Toggle an upvote for a question OR an answer (ids are unique across both).
  function toggleBusinessCommunityUpvote(id: string) {
    setBusinessCommunityUpvotes((prev) => {
      const on = prev.includes(id);
      const updated = on ? prev.filter((x) => x !== id) : [...prev, id];
      AsyncStorage.setItem(STORAGE_KEYS.BIZ_COMMUNITY_UPVOTES, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Safety ─────────────────────────────────────────────────────────
  async function blockCouple(coupleId: string): Promise<boolean> {
    if (!isMockId(coupleId)) {
      try {
        await createBlock({ toId: coupleId });
      } catch {
        return false;
      }
    }
    setBlocked((prev) => {
      if (prev.includes(coupleId)) return prev;
      const updated = [...prev, coupleId];
      AsyncStorage.setItem(STORAGE_KEYS.BLOCKED, JSON.stringify(updated));
      return updated;
    });
    // Blocking severs any existing follow/match relationship.
    setFollowing((prev) => {
      const updated = prev.filter((id) => id !== coupleId);
      AsyncStorage.setItem(STORAGE_KEYS.FOLLOWING, JSON.stringify(updated));
      return updated;
    });
    setMatches((prev) => {
      const updated = prev.filter((id) => id !== coupleId);
      AsyncStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(updated));
      return updated;
    });
    return true;
  }

  async function unblockCouple(coupleId: string): Promise<boolean> {
    if (!isMockId(coupleId)) {
      try {
        await deleteBlock(coupleId);
      } catch {
        return false;
      }
    }
    setBlocked((prev) => {
      const updated = prev.filter((id) => id !== coupleId);
      AsyncStorage.setItem(STORAGE_KEYS.BLOCKED, JSON.stringify(updated));
      return updated;
    });
    return true;
  }

  function hideCoupleFrom(coupleId: string, scope: HideScope | "all") {
    setHiddenFrom((prev) => {
      const scopes: HideScope[] = scope === "all" ? ["story", "post", "feed", "discover", "profile"] : [scope];
      const updated: HiddenFrom = { ...prev };
      for (const sc of scopes) {
        if (!updated[sc].includes(coupleId)) updated[sc] = [...updated[sc], coupleId];
      }
      AsyncStorage.setItem(STORAGE_KEYS.HIDDEN_FROM, JSON.stringify(updated));
      return updated;
    });
  }

  function unhideCoupleFrom(coupleId: string, scope: HideScope | "all") {
    setHiddenFrom((prev) => {
      const scopes: HideScope[] = scope === "all" ? ["story", "post", "feed", "discover", "profile"] : [scope];
      const updated: HiddenFrom = { ...prev };
      for (const sc of scopes) {
        updated[sc] = updated[sc].filter((id) => id !== coupleId);
      }
      AsyncStorage.setItem(STORAGE_KEYS.HIDDEN_FROM, JSON.stringify(updated));
      return updated;
    });
  }

  function storeAudienceRestrictions(updated: AudienceRestrictions) {
    audienceRestrictionsRef.current = updated;
    setAudienceRestrictions(updated);
    AsyncStorage.setItem(
      STORAGE_KEYS.AUDIENCE_RESTRICTIONS,
      JSON.stringify(updated),
    ).catch(() => {});
  }

  function mergeServerAudienceRestrictions(server: AudienceRestrictions) {
    const local = audienceRestrictionsRef.current;
    const updated: AudienceRestrictions = {
      post: [
        ...new Set([
          ...server.post,
          ...local.post.filter(isMockId),
        ]),
      ],
      story: [
        ...new Set([
          ...server.story,
          ...local.story.filter(isMockId),
        ]),
      ],
      profile: [
        ...new Set([
          ...server.profile,
          ...local.profile.filter(isMockId),
        ]),
      ],
    };
    storeAudienceRestrictions(updated);
  }

  async function setAudienceRestrictionNow(
    coupleId: string,
    scope: AudienceRestrictionScope | "all",
    restricted: boolean,
  ): Promise<boolean> {
    const current = audienceRestrictionsRef.current;
    const changedScopes: AudienceRestrictionScope[] =
      scope === "all" ? ["post", "story", "profile"] : [scope];
    const updated: AudienceRestrictions = {
      post: [...current.post],
      story: [...current.story],
      profile: [...current.profile],
    };
    for (const changedScope of changedScopes) {
      if (restricted && !updated[changedScope].includes(coupleId)) {
        updated[changedScope] = [...updated[changedScope], coupleId];
      } else if (!restricted) {
        updated[changedScope] = updated[changedScope].filter(
          (id) => id !== coupleId,
        );
      }
    }

    if (isMockId(coupleId)) {
      storeAudienceRestrictions(updated);
      return true;
    }

    const targetScopes: AudienceRestrictionScope[] = (
      ["post", "story", "profile"] as AudienceRestrictionScope[]
    ).filter((candidate) => updated[candidate].includes(coupleId));
    try {
      const server = await putAudienceRestrictions(coupleId, {
        scopes: targetScopes,
      });
      mergeServerAudienceRestrictions(server);
      return true;
    } catch {
      return false;
    }
  }

  function setAudienceRestriction(
    coupleId: string,
    scope: AudienceRestrictionScope | "all",
    restricted: boolean,
  ): Promise<boolean> {
    const previous =
      audienceRestrictionQueuesRef.current.get(coupleId) ??
      Promise.resolve(true);
    const queued = previous.then(() =>
      setAudienceRestrictionNow(coupleId, scope, restricted),
    );
    audienceRestrictionQueuesRef.current.set(coupleId, queued);
    queued.finally(() => {
      if (audienceRestrictionQueuesRef.current.get(coupleId) === queued) {
        audienceRestrictionQueuesRef.current.delete(coupleId);
      }
    });
    return queued;
  }

  function restrictAudience(
    coupleId: string,
    scope: AudienceRestrictionScope | "all",
  ): Promise<boolean> {
    return setAudienceRestriction(coupleId, scope, true);
  }

  function unrestrictAudience(
    coupleId: string,
    scope: AudienceRestrictionScope | "all",
  ): Promise<boolean> {
    return setAudienceRestriction(coupleId, scope, false);
  }

  async function reportCouple(
    coupleId: string,
    reason?: string,
    description?: string,
  ): Promise<{ reported: boolean; blocked: boolean }> {
    const report: FlagReport = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      coupleId,
      reason: reason ?? "Other",
      description: description?.trim() || undefined,
      timestamp: new Date().toISOString(),
    };
    if (!isMockId(coupleId)) {
      try {
        await createReport({
          targetId: coupleId,
          reason: report.reason,
          ...(report.description ? { description: report.description } : {}),
          contentType: "profile",
        });
      } catch {
        return { reported: false, blocked: false };
      }
    }
    setFlaggedProfiles((prev) => {
      const updated = [report, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.FLAGGED, JSON.stringify(updated));
      return updated;
    });
    return { reported: true, blocked: await blockCouple(coupleId) };
  }

  function dismissBadgePrompt() {
    setPendingBadge(null);
  }

  const followerIds = USER_FOLLOWER_IDS.filter(
    (id) => !removedFollowers.includes(id) && !blocked.includes(id),
  );

  // ── Badge activity snapshot ────────────────────────────────────────
  const activity: ActivitySnapshot = useMemo(() => {
    const messageCount = Object.values(conversations).reduce(
      (sum, msgs) => sum + msgs.filter((m) => m.senderId === "me").length,
      0,
    );
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const recentVibes = receivedVibes.filter(
      (v) => Date.now() - new Date(v.timestamp).getTime() < weekMs,
    ).length;
    const profileComplete =
      !!profile &&
      !!profile.name1 &&
      !!profile.name2 &&
      profile.interests.length > 0 &&
      !!profile.vibe &&
      profile.matchTypes.length > 0 &&
      (!!profile.profilePhoto || photos.length > 0);
    return {
      profileComplete,
      hasProfilePhoto: !!profile?.profilePhoto || photos.length > 0,
      interestsCount: profile?.interests.length ?? 0,
      postCount: userPosts.length,
      storyCount: myStory.length,
      vibesSent: sentVibes.length,
      vibesReceived: receivedVibes.length,
      followerCount: followerIds.length,
      followingCount: following.length,
      connectionCount: matches.length,
      messageCount,
      activeDays: streakDays,
      verified: !!(profile?.email1 && profile?.dob1),
      businessEnabled: !!profile?.matchTypes?.includes("networking"),
      locationsVisited: new Set(bookings.map((b) => b.venueName)).size,
      reportsReceived: 0,
      foundingMember: isFounder,
      trending: recentVibes >= 3,
      creator: profile?.creator?.status === "approved",
    };
  }, [profile, photos, userPosts, myStory, sentVibes, receivedVibes, following, followerIds.length, matches, conversations, streakDays, bookings, isFounder]);

  // Automatic badge engine: award newly-earned badges, expire dynamic ones.
  // Gated on an existing profile so celebrations never fire during onboarding.
  useEffect(() => {
    if (isLoading || !profile) return;
    const earnedNow = computeEarnedBadges(activity);
    setEarnedBadges((prev) => {
      const next = { ...prev };
      let changed = false;
      let newest: string | null = null;
      for (const id of earnedNow) {
        if (!next[id]) {
          next[id] = new Date().toISOString();
          changed = true;
          newest = id;
        }
      }
      // "Trending" is a temporary badge — drop it when activity drops.
      if (next.trending && !earnedNow.includes("trending")) {
        delete next.trending;
        changed = true;
      }
      if (changed) {
        AsyncStorage.setItem(STORAGE_KEYS.EARNED_BADGES, JSON.stringify(next));
        // The founding badge gets its own celebration screen (see the Founder
        // qualification effect), so it never routes through the generic modal.
        if (newest && newest !== "founding") {
          const def = getBadge(newest);
          if (def) setPendingBadge(def);
        }
      }
      return changed ? next : prev;
    });
  }, [activity, isLoading]);

  // Founder Badge Programme qualification. Under real authentication, the
  // server atomically allocates one of the 500 claim positions.
  // The first FOUNDER_CAP accounts that (1) finish onboarding, (2) pass identity
  // verification where required, and (3) accept the Terms are auto-enrolled:
  // the global counter ticks up, the account is stamped as a founder, and a
  // complimentary 12-month Premium window is granted. Guarded so each account
  // can only ever claim once (anti-abuse) and never past the cap.
  // Under real auth the founder counter lives on the server: refresh it (and
  // whether this account already claimed) whenever we're signed in.
  useEffect(() => {
    if (!serverAuth || !isSignedIn) return;
    let cancelled = false;
    (async () => {
      try {
        const status = await getFounderStatus();
        if (cancelled) return;
        // Server is authoritative under real auth: both the global counter
        // and whether THIS account has claimed (prevents inheriting a founder
        // flag from a different account's local state on the same device).
        setFounderCount(status.count);
        setIsFounder(status.claimed);
      } catch (_) {
        // Offline — keep the locally-persisted counter.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [serverAuth, isSignedIn]);

  // Server-verified Premium hydration. The server checks the account's real
  // RevenueCat entitlement and Founder claim — the app never decides Premium
  // locally under real auth, so paid features can't be unlocked by flipping a
  // device flag.
  const refreshPremiumStatus = useCallback(async (): Promise<boolean> => {
    if (!serverAuth || !isSignedIn) return false;
    try {
      const status = await getPremiumStatus();
      setServerPremium(status.premium);
      // A paid account may have paused matching. As soon as the server confirms
      // a downgrade, revoke that Premium-only setting and persist the free state.
      if (
        shouldRestoreMatchingForFreeAccount({
          hasPremium: status.premium,
          statusVerified: true,
          matchingEnabled,
        })
      ) {
        setMatchingEnabledState(true);
        AsyncStorage.setItem(STORAGE_KEYS.MATCHING_ENABLED, JSON.stringify(true));
      }
      if (status.founderPremiumUntil) {
        setPremiumUntil(status.founderPremiumUntil);
        AsyncStorage.setItem(
          STORAGE_KEYS.PREMIUM_UNTIL,
          JSON.stringify(status.founderPremiumUntil),
        );
      }
      return status.premium;
    } catch (_) {
      // Offline — keep the cached last-known value.
      return false;
    }
  }, [serverAuth, isSignedIn, matchingEnabled]);

  useEffect(() => {
    refreshPremiumStatus();
  }, [refreshPremiumStatus]);

  // Re-check premium whenever the app returns to the foreground so a
  // subscription lapse, renewal, or refund that happened while the app was
  // backgrounded is reflected without requiring a full relaunch.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshPremiumStatus();
      }
    });
    return () => sub.remove();
  }, [refreshPremiumStatus]);

  // Fail closed across account transitions: signing out (or switching
  // accounts) drops any previously-verified Premium until re-verified.
  useEffect(() => {
    if (!isSignedIn) setServerPremium(null);
  }, [isSignedIn]);

  useEffect(() => {
    if (isLoading || !profile) return;
    if (isFounder) return; // already claimed — one founder award per account
    if (founderCount >= FOUNDER_CAP) return; // programme closed

    // Verification proxy — matches the app's existing `activity.verified` rule
    // (an email + DOB on file), which every account type supplies at onboarding.
    const verifiedForFounder = !!(profile.email1 && profile.dob1);
    // Onboarding is deliberately minimal (interests are deferred to edit-profile
    // and the photo step is skippable), so completion = a saved profile with a
    // name. Requiring unreachable fields here would lock everyone out.
    const onboardingComplete = !!profile.name1;
    if (!verifiedForFounder || !onboardingComplete || !termsAccepted) return;

    const finalize = (count: number) => {
      const now = new Date();
      const until = new Date(now);
      until.setMonth(until.getMonth() + FOUNDER_PREMIUM_MONTHS);
      const qualifiedAt = now.toISOString();

      setFounderCount(count);
      setIsFounder(true);
      setFounderQualifiedAt(qualifiedAt);
      setPremiumUntil(until.toISOString());
      setPendingFounder(true);

      const record: FounderState = {
        count,
        claimed: true,
        qualifiedAt,
        celebrated: false,
      };
      AsyncStorage.setItem(STORAGE_KEYS.FOUNDER, JSON.stringify(record));
      AsyncStorage.setItem(STORAGE_KEYS.PREMIUM_UNTIL, JSON.stringify(until.toISOString()));
    };

    if (serverAuth) {
      // Real accounts claim through the server so the global counter is
      // authoritative and each account claims at most once (idempotent).
      const dateOfBirth = dobToIsoDate(profile.dob1);
      if (!dateOfBirth) return;
      attestFounderEligibility({ termsAccepted: true, dateOfBirth })
        .then(() => claimFounder())
        .then((status) => {
          if (status.claimed) finalize(status.count);
          else setFounderCount(status.count); // cap reached server-side
        })
        .catch(() => {
          // Offline — don't claim locally; we'll retry on a future launch.
        });
    } else {
      finalize(founderCount + 1);
    }
  }, [isLoading, profile, isFounder, founderCount, termsAccepted, serverAuth]);

  function setPreviewPremium(on: boolean) {
    setPremiumManual(on);
    AsyncStorage.setItem(STORAGE_KEYS.PREMIUM, JSON.stringify(on));
  }

  const earnedBadgeIds = Object.keys(earnedBadges);

  const boostActive = boostUntil != null && boostUntil > Date.now();

  const liveUsage = rollUsage(usage);
  const remaining: Remaining = {
    swipes: isPremium ? Infinity : Math.max(0, FREE_LIMITS.swipesPerDay - liveUsage.swipes),
    likes: isPremium ? Infinity : Math.max(0, FREE_LIMITS.likesPerDay - liveUsage.likes),
    reveals: isPremium ? Infinity : Math.max(0, FREE_LIMITS.revealsPerDay - liveUsage.reveals),
    vibes: isPremium ? Infinity : Math.max(0, FREE_LIMITS.vibesPerDay - liveUsage.vibes),
    stories: isPremium ? Infinity : Math.max(0, FREE_LIMITS.storiesPerDay - liveUsage.stories),
    posts: isPremium ? Infinity : Math.max(0, FREE_LIMITS.postsPerWeek - liveUsage.posts),
    photos: isPremium ? Infinity : Math.max(0, FREE_LIMITS.photos - photos.length),
  };
  const revealedIds = liveUsage.revealedIds;

  const activeDeals = businessDeals.filter((d) => new Date(d.expiresAt).getTime() > Date.now());

  const myPosts = businessPosts.filter((p) => p.businessId === "me");
  const businessAnalytics: BusinessAnalytics = {
    profileViews: 128 + myPosts.length * 14 + businessMatches.length * 9,
    postEngagement: myPosts.reduce(
      (sum, p) =>
        sum +
        p.likes +
        (likedBusinessPosts.includes(p.id) ? 1 : 0) +
        p.comments +
        (businessComments[p.id]?.length ?? 0) +
        (p.shares ?? 0),
      0,
    ),
    posts: myPosts.length,
    connectionRequests: Object.values(businessConnections).filter((s) => s === "pending").length,
    connections: Object.values(businessConnections).filter((s) => s === "connected").length,
    leads: claimedDeals.length + collabInterests.length,
    matches: businessMatches.length,
    dealClaims: businessDeals.filter((d) => d.businessId === "me").reduce((s, d) => s + d.claimed, 0),
    collabInterest: collabOpportunities
      .filter((c) => c.businessId === "me")
      .reduce((s, c) => s + c.interested, 0),
  };

  return (
    <AppContext.Provider
      value={{
        profile,
        isLoading,
        liked,
        passed,
        matches,
        couples,
        conversations,
        houseMessages,
        streakDays,
        circles,
        bookings,
        photos,
        memories,
        addMemory,
        removeMemory,
        updateMemoryCaption,
        photoCaptions,
        photoTrims,
        circleRooms,
        circleMessages,
        suggestedCircles,
        userPosts,
        myStory,
        remoteFeedPosts,
        remoteStories,
        loadServerComments,
        serverUnread,
        serverActivity,
        syncPeerMessages,
        realtimeConnected,
        retryMessage,
        markChatRead,
        markActivityAllRead,
        postComments,
        postLikes,
        postSaves,
        likedComments,
        myComments,
        toggleCommentLike,
        isCommentLiked,
        togglePostLike,
        togglePostSave,
        postShares,
        recordPostShare,
        shareStats,
        recordExternalShare,
        profileCompletion,
        inviteVisible,
        dismissInvite,
        addStoryCard,
        isPremium,
        premiumUntil,
        previewPremium: premiumManual,
        setPreviewPremium,
        founderCount,
        founderCap: FOUNDER_CAP,
        founderRemaining,
        founderClosed,
        isFounder,
        founderQualifiedAt,
        pendingFounder,
        dismissFounderCelebration,
        termsAccepted,
        acceptTerms,
        remaining,
        revealedIds,
        revealLike,
        upgradePrompt,
        promptUpgrade,
        upgradeToPremium,
        refreshPremiumStatus,
        isBusiness,
        canPublishBusiness,
        applyCreator,
        updateCreatorProfile,
        removeCreator,
        dismissUpgrade,
        setupProfile,
        getSharedAccountMembers,
        sendSecondPersonInvite,
        saveCredentials,
        isEmailRegistered,
        isAccountNameTakenOnServer,
        deleteServerAccount,
        isPasswordRegistered,
        verifyCredentials,
        updateProfile,
        setStoryCover,
        clearStoryCover,
        likeCouple,
        passCouple,
        lastSwipe,
        undoSwipe,
        sendMessage,
        reactToMessage,
        reactToHouseMessage,
        reactToCircleMessage,
        canPromote,
        campaigns,
        createCampaign,
        setCampaignState,
        sendHouseMessage,
        duoConnect,
        answerDuoConnect,
        reactDuoConnect,
        commentDuoConnect,
        toggleDuoFavourite,
        sendDuoQuestion,
        completeWeeklyChallenge,
        unmatch,
        addToCircle,
        removeFromCircle,
        addBooking,
        cancelBooking,
        markReviewed,
        addPhoto,
        removePhoto,
        updatePhotoCaption,
        createCircleRoom,
        sendCircleMessage,
        joinCircle,
        leaveCircle,
        addUserPost,
        travelPosts,
        addTravelPost,
        removeTravelPost,
        composerDraft,
        saveComposerDraft,
        clearComposerDraft,
        editorPresets,
        saveEditorPreset,
        removeEditorPreset,
        removeUserPost,
        updateUserPostCaption,
        addStorySegment,
        removeStorySegment,
        addPostComment,
        following,
        isFollowing,
        followCouple,
        unfollowCouple,
        followerIds,
        removeFollower,
        sentVibes,
        receivedVibes,
        profileViews,
        boostUntil,
        boostActive,
        activateBoost,
        sendVibe,
        hasVibed,
        removeVibe,
        setTravelMode,
        setMatchingInterests,
        updateBusinessProfile,
        businessPosts,
        addBusinessPost,
        updateBusinessPost,
        deleteBusinessPost,
        likedBusinessPosts,
        toggleBusinessLike,
        savedBusinessPosts,
        toggleBusinessSave,
        businessConnections,
        requestBusinessConnection,
        businessComments,
        addBusinessComment,
        voteBusinessPoll,
        businessPollVotes,
        businessCommunityQuestions,
        askBusinessCommunityQuestion,
        answerBusinessCommunityQuestion,
        businessCommunityUpvotes,
        toggleBusinessCommunityUpvote,
        collabOpportunities,
        addCollabOpportunity,
        collabInterests,
        toggleCollabInterest,
        businessSwipes,
        businessMatches,
        swipeBusiness,
        businessDeals,
        activeDeals,
        createBusinessDeal,
        claimedDeals,
        claimDeal,
        businessAnalytics,
        blocked,
        blockCouple,
        unblockCouple,
        reportCouple,
        flaggedProfiles,
        hiddenFrom,
        hideCoupleFrom,
        unhideCoupleFrom,
        audienceRestrictions,
        restrictAudience,
        unrestrictAudience,
        activity,
        earnedBadges,
        earnedBadgeIds,
        pendingBadge,
        dismissBadgePrompt,
        bucketList,
        addBucketItem,
        updateBucketItem,
        deleteBucketItem,
        toggleBucketVisibility,
        reorderBucketItem,
        completeBucketItem,
        reopenBucketItem,
        passport,
        addPassportEntry,
        updatePassportEntry,
        togglePassportHidden,
        removePassportEntry,
        communityQuestions,
        askQuestion,
        replyToQuestion,
        toggleQuestionLike,
        toggleReplyLike,
        toggleFollowQuestion,
        toggleSaveQuestion,
        reportQuestion,
        weeklyChallenge,
        challengeCompletions,
        joinedChallenges,
        joinChallenge,
        leaveChallenge,
        completeChallenge,
        toggleChallengeLike,
        commentOnChallenge,
        calendarEvents,
        addCalendarEvent,
        updateCalendarEvent,
        deleteCalendarEvent,
        nearbyActivity,
        nearbyVisibility,
        setNearbyVisibility,
        matchingEnabled,
        profileViewHistoryEnabled,
        setProfileViewHistoryEnabled,
        setMatchingEnabled,
        toggleNearbyLike,
        toggleNearbySave,
        commentOnNearby,
        weekendAvailability,
        myWeekendAvailability,
        setMyAvailability,
        clearMyAvailability,
        weekendFreeReceived,
        weekendFreeSent,
        sendWeekendFree,
        dismissWeekendFree,
        recommendations,
        addRecommendation,
        updateRecommendation,
        toggleRecommendationLike,
        toggleRecommendationSave,
        toggleRecommendationFollow,
        commentOnRecommendation,
        recommendationToBucketList,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
