export type BusinessLinkType =
  | "website"
  | "instagram"
  | "linkedin"
  | "amazon"
  | "etsy"
  | "tiktok"
  | "facebook"
  | "twitter"
  | "youtube"
  | "linktree"
  | "other";

export interface BusinessLink {
  type: BusinessLinkType;
  url: string;
}

export interface LinkPlatform {
  type: BusinessLinkType;
  label: string;
  icon: string;
  placeholder: string;
}

export const LINK_PLATFORMS: LinkPlatform[] = [
  { type: "website", label: "Website", icon: "globe", placeholder: "yoursite.com" },
  { type: "instagram", label: "Instagram", icon: "instagram", placeholder: "instagram.com/yourbiz" },
  { type: "linkedin", label: "LinkedIn", icon: "linkedin", placeholder: "linkedin.com/company/…" },
  { type: "amazon", label: "Amazon", icon: "shopping-cart", placeholder: "amazon.com/shops/…" },
  { type: "etsy", label: "Etsy", icon: "shopping-bag", placeholder: "etsy.com/shop/…" },
  { type: "tiktok", label: "TikTok", icon: "music", placeholder: "tiktok.com/@yourbiz" },
  { type: "facebook", label: "Facebook", icon: "facebook", placeholder: "facebook.com/yourbiz" },
  { type: "twitter", label: "X", icon: "twitter", placeholder: "x.com/yourbiz" },
  { type: "youtube", label: "YouTube", icon: "youtube", placeholder: "youtube.com/@yourbiz" },
  { type: "linktree", label: "Linktree", icon: "link-2", placeholder: "linktr.ee/yourbiz" },
  { type: "other", label: "Other", icon: "link", placeholder: "https://…" },
];

export function linkMeta(type: BusinessLinkType): LinkPlatform {
  return LINK_PLATFORMS.find((p) => p.type === type) ?? LINK_PLATFORMS[LINK_PLATFORMS.length - 1];
}
