import type { ImageSourcePropType } from "react-native";

import type { TravelPost } from "@/context/AppContext";
import { MEDIA_VIDEOS, NEARBY_IMAGES, RECOMMEND_IMAGES, MEDIA_IMAGES, COUPLE_IMAGES } from "@/data/imageAssets";

// ── Travel & Holidays seed content ──────────────────────────────────────────
// Seed posts use "seed:<key>" media URIs that resolve to bundled assets via
// resolveTravelSource. User uploads store real file URIs and resolve to
// { uri } sources. Seed ids are prefixed "seed-" so they are never deletable.

const SEED_PREFIX = "seed:";

export function isSeedTravelPost(post: TravelPost): boolean {
  return post.id.startsWith("seed-");
}

/** Resolve a travel media uri to an expo-image / expo-video source. */
export function resolveTravelSource(uri: string): ImageSourcePropType | number | { uri: string } | undefined {
  if (!uri.startsWith(SEED_PREFIX)) return { uri };
  const key = uri.slice(SEED_PREFIX.length);
  return (
    MEDIA_VIDEOS[key] ??
    NEARBY_IMAGES[key] ??
    RECOMMEND_IMAGES[key] ??
    MEDIA_IMAGES[key] ??
    COUPLE_IMAGES[key]
  );
}

export const TRAVEL_SEED_POSTS: TravelPost[] = [
  {
    id: "seed-1",
    media: [{ uri: "seed:clip_1", kind: "video" }],
    destination: "Santorini, Greece",
    hotel: "Grace Hotel, Imerovigli",
    activities: ["Sunset sailing", "Cliffside walks", "Wine tasting"],
    budgetTier: "luxury",
    priceNote: "£1,400pp · 5 nights",
    food: "Metaxi Mas taverna — book ahead; fresh seafood in Amoudi Bay",
    description: "Anniversary trip around Oia and Imerovigli. October crowds were much kinder than August.",
    tips: "Stay in Imerovigli for the caldera views without the Oia prices.",
    author: { accountId: "c5", name: "Zara & Daniel", photo: "couple_5" },
    social: { likes: 184, comments: 21, saves: 67, shares: 18 },
    timestamp: "2026-08-02T10:00:00.000Z",
  },
  {
    id: "seed-2",
    media: [{ uri: "seed:nb_rooftop", kind: "image" }],
    destination: "Lisbon, Portugal",
    hotel: "Memmo Alfama",
    activities: ["Rooftop bars", "Tram 28", "Day trip to Sintra"],
    budgetTier: "mid",
    priceNote: "£520pp · 4 nights",
    food: "Time Out Market for variety, pastéis de nata at Manteigaria",
    description: "Perfect long-weekend city break — everything walkable, great light for photos.",
    tips: "Buy the Viva Viagem card straight away; taxis to Sintra beat the queue for the train back.",
    author: { accountId: "c1", name: "Marcus & Sofia", photo: "couple_1" },
    social: { likes: 132, comments: 14, saves: 49, shares: 11 },
    timestamp: "2026-07-28T10:00:00.000Z",
  },
  {
    id: "seed-3",
    media: [{ uri: "seed:nb_wine", kind: "image" }],
    destination: "Tuscany, Italy",
    hotel: "Agriturismo Il Rigo",
    activities: ["Vineyard tours", "Cooking class", "Hot springs at Saturnia"],
    budgetTier: "mid",
    priceNote: "£700pp · 6 nights",
    food: "Osteria del Teatro in Cortona; agriturismo dinners are the real win",
    tips: "Hire a car — the best vineyards and hill towns aren't reachable by train.",
    author: { accountId: "c4", name: "Oliver & Amara", photo: "couple_4" },
    social: { likes: 205, comments: 18, saves: 82, shares: 25 },
    timestamp: "2026-07-20T10:00:00.000Z",
  },
  {
    id: "seed-4",
    media: [{ uri: "seed:clip_2", kind: "video" }],
    destination: "Marrakech, Morocco",
    hotel: "Riad Yasmine",
    activities: ["Souk shopping", "Hammam spa", "Agafay desert dinner"],
    budgetTier: "budget",
    priceNote: "£380pp · 4 nights",
    food: "Nomad for rooftop dinner, street food tour in Jemaa el-Fnaa",
    description: "Colour everywhere. The riad was half the price of a hotel and twice the charm.",
    tips: "Agree taxi fares before you get in, and carry small notes for the souks.",
    author: { accountId: "c3", name: "Aisha & Tom", photo: "couple_3" },
    social: { likes: 163, comments: 27, saves: 54, shares: 19 },
    timestamp: "2026-07-12T10:00:00.000Z",
  },
  {
    id: "seed-5",
    media: [{ uri: "seed:nb_cafe", kind: "image" }],
    destination: "Copenhagen, Denmark",
    hotel: "Hotel Sanders",
    activities: ["Cycling", "Canal swim", "Design museums"],
    budgetTier: "luxury",
    priceNote: "£900pp · 4 nights",
    food: "Smørrebrød at Aamanns; book Noma-alumni spots weeks ahead",
    tips: "Rent bikes on day one — it's genuinely the fastest way around.",
    author: { accountId: "c8", name: "Chloe & Raj", photo: "couple_3" },
    social: { likes: 117, comments: 9, saves: 43, shares: 8 },
    timestamp: "2026-07-05T10:00:00.000Z",
  },
  {
    id: "seed-6",
    media: [{ uri: "seed:nb_music", kind: "image" }],
    destination: "Budapest, Hungary",
    hotel: "Hotel Rum",
    activities: ["Thermal baths", "Ruin bars", "Danube cruise"],
    budgetTier: "budget",
    priceNote: "£300pp · 3 nights",
    food: "Lángos at the Central Market Hall, goulash at Gettó Gulyás",
    description: "Cheapest city break we've done that still felt special.",
    tips: "Széchenyi baths at 7am — you'll have the outdoor pools almost to yourselves.",
    author: { accountId: "c2", name: "Priya & James", photo: "couple_2" },
    social: { likes: 96, comments: 12, saves: 38, shares: 7 },
    timestamp: "2026-06-27T10:00:00.000Z",
  },
  {
    id: "seed-7",
    media: [{ uri: "seed:clip_3", kind: "video" }],
    destination: "Amalfi Coast, Italy",
    hotel: "Casa Angelina, Praiano",
    activities: ["Boat day to Capri", "Path of the Gods hike", "Limoncello tasting"],
    budgetTier: "luxury",
    priceNote: "£1,600pp · 7 nights",
    food: "Lo Scoglio for spaghetti alla Nerano — arrive by boat if you can",
    tips: "Base yourselves in Praiano, not Positano — same views, calmer evenings.",
    author: { accountId: "c7", name: "Leila & Noah", photo: "couple_2" },
    social: { likes: 228, comments: 31, saves: 91, shares: 29 },
    timestamp: "2026-06-18T10:00:00.000Z",
  },
  {
    id: "seed-8",
    media: [{ uri: "seed:rec_brockwell", kind: "image" }],
    destination: "Lake District, UK",
    hotel: "The Punch Bowl Inn",
    activities: ["Fell walking", "Wild swimming", "Pub lunches"],
    budgetTier: "budget",
    priceNote: "£220pp · 3 nights",
    food: "Sticky toffee pudding at the Cartmel village shop",
    description: "No flights, no faff — just boots, rain jackets and the best views in England.",
    tips: "Book Sunday lunch pubs in advance; everything fills up by noon.",
    author: { accountId: "c6", name: "Sophie & Kwame", photo: "couple_1" },
    social: { likes: 88, comments: 7, saves: 34, shares: 6 },
    timestamp: "2026-06-10T10:00:00.000Z",
  },
];
