import { randomUUID } from "node:crypto";
import pg from "pg";

const { Pool } = pg;

type SeedProfile = {
  id: string;
  name1: string;
  name2: string;
  age1: number;
  age2: number;
  location: string;
  about: string;
  interests: string[];
  vibe: string;
  verified: boolean;
  coupleLevel: number;
  gradientColors: string[];
  matchTypes: string[];
  accountType: string;
  lat: number;
  lng: number;
  profilePhoto: string;
};

const SEED: SeedProfile[] = [
  {
    id: "c1",
    name1: "Marcus",
    name2: "Sofia",
    age1: 29,
    age2: 27,
    location: "Brixton, London",
    about:
      "We love exploring hidden gems and trying new restaurants. Always up for a games night or rooftop adventures. Moved to South London 2 years ago and still discovering amazing places.",
    interests: ["Food", "Travel", "Board Games", "Photography", "Wine"],
    vibe: "Social Explorers",
    verified: true,
    coupleLevel: 5,
    gradientColors: ["#6C3BFF", "#4A90E2"],
    matchTypes: ["social", "double-date", "friendship"],
    accountType: "couple",
    lat: 51.4613,
    lng: -0.1156,
    profilePhoto: "couple_1",
  },
  {
    id: "c2",
    name1: "Priya",
    name2: "James",
    age1: 31,
    age2: 33,
    location: "Clapham, London",
    about:
      "Entrepreneurs who love fitness, brunch, and meeting ambitious people. We host monthly networking dinners and are always looking for our next adventure.",
    interests: ["Fitness", "Brunch", "Business", "Yoga", "Tech"],
    vibe: "Power Networkers",
    verified: true,
    coupleLevel: 8,
    gradientColors: ["#FF8C42", "#FFB347"],
    matchTypes: ["networking", "social"],
    accountType: "business",
    lat: 51.4617,
    lng: -0.1381,
    profilePhoto: "couple_2",
  },
  {
    id: "c3",
    name1: "Aisha",
    name2: "Tom",
    age1: 26,
    age2: 28,
    location: "Peckham, London",
    about:
      "Creative couple — she's a designer, he's a musician. We're into art galleries, live music, and finding the best hidden bars in South London.",
    interests: ["Art", "Music", "Cocktails", "Design", "Culture"],
    vibe: "Creative Souls",
    verified: false,
    coupleLevel: 3,
    gradientColors: ["#FF6B6B", "#FFA07A"],
    matchTypes: ["social", "double-date"],
    accountType: "friends",
    lat: 51.4736,
    lng: -0.0695,
    profilePhoto: "couple_3",
  },
  {
    id: "c4",
    name1: "Oliver",
    name2: "Amara",
    age1: 34,
    age2: 32,
    location: "Battersea, London",
    about:
      "Foodies and fitness fanatics. We do parkrun on Saturdays then brunch after. Looking for couples who enjoy the finer things without taking themselves too seriously.",
    interests: ["Running", "Brunch", "Cooking", "Cycling", "Markets"],
    vibe: "Weekend Warriors",
    verified: true,
    coupleLevel: 6,
    gradientColors: ["#2ECC71", "#1ABC9C"],
    matchTypes: ["social", "double-date", "friendship"],
    accountType: "group",
    lat: 51.478,
    lng: -0.1612,
    profilePhoto: "couple_4",
  },
  {
    id: "c5",
    name1: "Zara",
    name2: "Daniel",
    age1: 27,
    age2: 29,
    location: "Herne Hill, London",
    about:
      "Travellers at heart, homebody when we need to be. We've been to 30 countries together and love sharing stories over good food and even better drinks.",
    interests: ["Travel", "Hiking", "Street Food", "Photography", "Dogs"],
    vibe: "Global Adventurers",
    verified: true,
    coupleLevel: 7,
    gradientColors: ["#9B59B6", "#8E44AD"],
    matchTypes: ["social", "friendship"],
    accountType: "friends",
    lat: 51.4516,
    lng: -0.0994,
    profilePhoto: "couple_5",
  },
  {
    id: "c6",
    name1: "Sophie",
    name2: "Kwame",
    age1: 30,
    age2: 31,
    location: "Dulwich, London",
    about:
      "Parents of a rescue dog named Biscuit. We love farmers markets, Sunday roasts, and any excuse to find a good pub garden. Down to earth, fun people.",
    interests: ["Dogs", "Pubs", "Cooking", "Markets", "Gardening"],
    vibe: "Laid-back Locals",
    verified: false,
    coupleLevel: 4,
    gradientColors: ["#F39C12", "#E67E22"],
    matchTypes: ["social", "double-date", "friendship"],
    accountType: "group",
    lat: 51.4408,
    lng: -0.0886,
    profilePhoto: "couple_1",
  },
  {
    id: "c7",
    name1: "Leila",
    name2: "Noah",
    age1: 25,
    age2: 26,
    location: "Stockwell, London",
    about:
      "Recently moved to London from Manchester. Still figuring out our favourite spots but loving every minute. Looking for couples to explore with!",
    interests: ["Nightlife", "Live Music", "Comedy Shows", "Film", "Coffee"],
    vibe: "City Newcomers",
    verified: false,
    coupleLevel: 2,
    gradientColors: ["#3498DB", "#2980B9"],
    matchTypes: ["social", "friendship"],
    accountType: "couple",
    lat: 51.4723,
    lng: -0.1245,
    profilePhoto: "couple_2",
  },
  {
    id: "c8",
    name1: "Chloe",
    name2: "Raj",
    age1: 35,
    age2: 36,
    location: "Streatham, London",
    about:
      "Finance professionals who love fine dining, theatre, and anything cultural. Always looking for refined experiences and interesting conversations.",
    interests: ["Fine Dining", "Theatre", "Wine", "Art", "Travel"],
    vibe: "Culture Connoisseurs",
    verified: true,
    coupleLevel: 9,
    gradientColors: ["#1C2833", "#2C3E50"],
    matchTypes: ["networking", "double-date", "social"],
    accountType: "business",
    lat: 51.424,
    lng: -0.1271,
    profilePhoto: "couple_3",
  },
];

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set.");
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  for (const s of SEED) {
    await pool.query(
      `INSERT INTO accounts (id, clerk_user_id, email)
       VALUES ($1, NULL, NULL)
       ON CONFLICT (id) DO NOTHING`,
      [s.id],
    );

    await pool.query(
      `INSERT INTO profiles (
         id, account_id, account_type, name1, name2, age1, age2, about, vibe,
         interests, match_types, location, lat, lng, profile_photo,
         gradient_colors, verified, couple_level
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9,
         $10, $11, $12, $13, $14, $15,
         $16, $17, $18
       )
       ON CONFLICT (account_id) DO NOTHING`,
      [
        randomUUID(),
        s.id,
        s.accountType,
        s.name1,
        s.name2,
        s.age1,
        s.age2,
        s.about,
        s.vibe,
        s.interests,
        s.matchTypes,
        s.location,
        s.lat,
        s.lng,
        s.profilePhoto,
        s.gradientColors,
        s.verified,
        s.coupleLevel,
      ],
    );
  }

  console.log(`Seeded ${SEED.length} demo accounts.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
