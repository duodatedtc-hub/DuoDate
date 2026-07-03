import type { ImageSourcePropType } from "react-native";

// Local generated images, keyed so data files can reference them by string.
export const COUPLE_IMAGES: Record<string, ImageSourcePropType> = {
  couple_1: require("../assets/images/couple_1.jpg"),
  couple_2: require("../assets/images/couple_2.jpg"),
  couple_3: require("../assets/images/couple_3.jpg"),
  couple_4: require("../assets/images/couple_4.jpg"),
  couple_5: require("../assets/images/couple_5.jpg"),
};

export const MEDIA_IMAGES: Record<string, ImageSourcePropType> = {
  venue_1: require("../assets/images/venue_1.jpg"),
  venue_2: require("../assets/images/venue_2.jpg"),
  venue_3: require("../assets/images/venue_3.jpg"),
  venue_4: require("../assets/images/venue_4.jpg"),
  venue_5: require("../assets/images/venue_5.jpg"),
};

// Local generated placeholder photos for seed recommendations, keyed by string.
export const RECOMMEND_IMAGES: Record<string, ImageSourcePropType> = {
  rec_skylight: require("../assets/images/rec_skylight.png"),
  rec_littlenans: require("../assets/images/rec_littlenans.png"),
  rec_crystalpalace: require("../assets/images/rec_crystalpalace.png"),
  rec_vault: require("../assets/images/rec_vault.png"),
  rec_brockwell: require("../assets/images/rec_brockwell.png"),
  rec_bar: require("../assets/images/venue_bar.png"),
  rec_restaurant: require("../assets/images/venue_restaurant.png"),
  rec_bowling: require("../assets/images/venue_bowling.png"),
};

export function recommendImage(key?: string | null): ImageSourcePropType | undefined {
  return key ? RECOMMEND_IMAGES[key] : undefined;
}

// Local generated thumbnails for seed nearby activity, keyed by string.
export const NEARBY_IMAGES: Record<string, ImageSourcePropType> = {
  nb_rooftop: require("../assets/images/nb_rooftop.png"),
  nb_bowling: require("../assets/images/nb_bowling.png"),
  nb_cocktail: require("../assets/images/nb_cocktail.png"),
  nb_wine: require("../assets/images/nb_wine.png"),
  nb_music: require("../assets/images/nb_music.png"),
  nb_cafe: require("../assets/images/nb_cafe.png"),
  nb_bar: require("../assets/images/venue_bar.png"),
  nb_restaurant: require("../assets/images/venue_restaurant.png"),
};

export function nearbyImage(key?: string | null): ImageSourcePropType | undefined {
  return key ? NEARBY_IMAGES[key] : undefined;
}

// Local placeholder video clips for feed posts, keyed by string.
export const MEDIA_VIDEOS: Record<string, number> = {
  clip_1: require("../assets/videos/clip_1.mp4"),
  clip_2: require("../assets/videos/clip_2.mp4"),
  clip_3: require("../assets/videos/clip_3.mp4"),
};

export function coupleImage(key?: string | null): ImageSourcePropType | undefined {
  return key ? COUPLE_IMAGES[key] : undefined;
}

export function mediaImage(key?: string | null): ImageSourcePropType | undefined {
  return key ? MEDIA_IMAGES[key] : undefined;
}

export function mediaVideo(key?: string | null): number | undefined {
  return key ? MEDIA_VIDEOS[key] : undefined;
}

// Resolve a feed media item (image or video) to a source usable by
// expo-image (<Image source>) / expo-video (useVideoPlayer). Local requires
// resolve to numbers; missing keys return undefined so callers can fall back.
export function feedMediaSource(item: {
  key: string;
  kind: "image" | "video";
}): ImageSourcePropType | number | undefined {
  if (item.kind === "video") return MEDIA_VIDEOS[item.key];
  return COUPLE_IMAGES[item.key] ?? MEDIA_IMAGES[item.key];
}
