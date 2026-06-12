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

export function coupleImage(key?: string | null): ImageSourcePropType | undefined {
  return key ? COUPLE_IMAGES[key] : undefined;
}

export function mediaImage(key?: string | null): ImageSourcePropType | undefined {
  return key ? MEDIA_IMAGES[key] : undefined;
}
