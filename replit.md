# DuoDate

A premium social discovery mobile app where couples connect with other couples for double dates, social experiences, games nights, and networking.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo (React Native) — `artifacts/mobile`
- API: Express 5 — `artifacts/api-server`
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Mobile app: `artifacts/mobile/`
  - Screens: `app/(tabs)/` — 5 tabs (Discover, Matches, Experiences, Messages, Profile)
  - Screens: `app/onboarding.tsx`, `app/chat/[id].tsx`, `app/couple/[id].tsx`
  - Mock data: `data/mockData.ts`
  - Global state: `context/AppContext.tsx` (AsyncStorage-backed)
  - Brand colors: `constants/colors.ts`
  - Assets: `assets/images/` (generated venue photos + icon)
- API spec: `lib/api-spec/openapi.yaml`
- DB schema: `lib/db/src/schema/`

## Architecture decisions

- First build is frontend-only with AsyncStorage. No backend calls needed yet.
- Mock data in `data/mockData.ts` simulates 8 couples, 8 experiences, initial conversations.
- 75% match rate when liking a couple (demo mode).
- AppContext persists all state (liked, passed, matches, conversations, streak) to AsyncStorage.
- Swipe cards use PanResponder + Animated (no Reanimated needed for this use case).
- Images use LinearGradient placeholders for couple cards; real photos for venues.

## Product

- **Onboarding**: 4-step setup (names, interests, vibe, goals). Saved to AsyncStorage.
- **Discover tab**: Swipeable couple cards with like/pass + match modal animation.
- **Matches tab**: List of matched couples with quick-chat action.
- **Experiences tab**: Browse curated South London venues by category. Tap to request booking.
- **Messages tab**: Real-time-style conversations with matched couples + icebreaker prompts.
- **Profile tab**: Couple profile, streak counter, level badge, achievements, interests.
- **Chat screen**: Full messaging with inverted FlatList + icebreaker suggestions.
- **Couple detail screen**: Full profile view with unmatch/report actions.

## User preferences

- NOT a hookup app. Brand tone is premium, safe, social, emotionally intelligent.
- Starting in South London only.
- Brand colors: Primary #6C3BFF (purple), Secondary #4A90E2 (blue), Accent #FF8C42 (orange).

## Gotchas

- Do NOT use the `uuid` package in Expo — use `Date.now().toString() + Math.random()` instead.
- expo-linear-gradient is pre-installed in the mobile package.
- @react-native-async-storage/async-storage is pre-installed.
- Run `pnpm --filter @workspace/mobile run dev` only via workflow, never directly.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
