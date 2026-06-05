export type BookingStatus =
  | "pending"
  | "awaiting_venue"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "refunded";

export type CancellationPolicy = "flexible" | "standard" | "non_refundable";
export type PricingType = "per_couple" | "per_person";
export type PaymentMethod = "card" | "apple_pay" | "google_pay" | "paypal";

export interface ExperiencePackage {
  id: string;
  experienceId: string;
  name: string;
  description: string;
  priceAmount: number;
  pricingType: PricingType;
  cancellationPolicy: CancellationPolicy;
  maxCapacity: number;
  minCapacity: number;
  included: string[];
  notIncluded: string[];
  availableDates: string[];
  availableTimes: string[];
  durationMinutes: number;
}

export interface SplitPaymentParticipant {
  coupleId: string;
  names: string;
  amountDue: number;
  amountPaid: number;
  status: "pending" | "paid" | "declined";
}

export interface Booking {
  id: string;
  bookingRef: string;
  experienceId: string;
  experienceName: string;
  venueName: string;
  packageId: string;
  packageName: string;
  date: string;
  time: string;
  attendees: number;
  totalAmount: number;
  pricingType: PricingType;
  paymentMethod: PaymentMethod;
  status: BookingStatus;
  cancellationPolicy: CancellationPolicy;
  splitPayment: boolean;
  participants: SplitPaymentParticipant[];
  specialNotes: string;
  createdAt: string;
  reviewId?: string;
}

export const EXPERIENCE_PACKAGES: ExperiencePackage[] = [
  {
    id: "pkg_e1",
    experienceId: "e1",
    name: "Cocktails & Connections",
    description: "An elevated rooftop cocktail experience designed for couples wanting to socialise and unwind with stunning Brixton views. Enjoy a curated welcome cocktail while soaking up panoramic South London sunsets.",
    priceAmount: 45,
    pricingType: "per_couple",
    cancellationPolicy: "flexible",
    maxCapacity: 20,
    minCapacity: 2,
    included: ["Reserved rooftop table", "Welcome cocktail each", "Snack platter for two", "Priority entry"],
    notIncluded: ["Additional drinks", "Full food menu", "Gratuities"],
    availableDates: ["Fri 13 Jun", "Sat 14 Jun", "Fri 20 Jun", "Sat 21 Jun", "Fri 27 Jun"],
    availableTimes: ["6:00 PM", "7:30 PM", "9:00 PM"],
    durationMinutes: 120,
  },
  {
    id: "pkg_e2",
    experienceId: "e2",
    name: "Chef's Tasting Menu",
    description: "A six-course tasting menu crafted from locally-sourced seasonal ingredients at one of South London's most acclaimed restaurants. A truly unforgettable dining experience.",
    priceAmount: 95,
    pricingType: "per_couple",
    cancellationPolicy: "standard",
    maxCapacity: 12,
    minCapacity: 2,
    included: ["Reserved table for two", "6-course tasting menu", "Amuse-bouche", "Tea or coffee to finish"],
    notIncluded: ["Wine pairing (£35 supplement)", "Additional courses", "Gratuities"],
    availableDates: ["Thu 12 Jun", "Fri 13 Jun", "Sat 14 Jun", "Thu 19 Jun", "Fri 20 Jun"],
    availableTimes: ["6:30 PM", "8:00 PM"],
    durationMinutes: 180,
  },
  {
    id: "pkg_e3",
    experienceId: "e3",
    name: "Neon Bowling Night",
    description: "Two lanes under neon lights — the ultimate friendly competition between two couples. Cheer each other on across two hours of strikes, spares, and laughter.",
    priceAmount: 35,
    pricingType: "per_couple",
    cancellationPolicy: "flexible",
    maxCapacity: 8,
    minCapacity: 2,
    included: ["1 bowling lane for 2 hours", "Shoe hire", "Scoreboard", "1 round of nachos"],
    notIncluded: ["Drinks", "Additional games", "Gratuities"],
    availableDates: ["Sat 14 Jun", "Sun 15 Jun", "Sat 21 Jun", "Sun 22 Jun"],
    availableTimes: ["5:00 PM", "7:00 PM", "9:00 PM"],
    durationMinutes: 120,
  },
  {
    id: "pkg_e4",
    experienceId: "e4",
    name: "Escape Room Challenge",
    description: "Race against the clock in an immersive puzzle room — perfect for two couples who love a challenge. Work together to crack clues and escape before time runs out.",
    priceAmount: 28,
    pricingType: "per_person",
    cancellationPolicy: "flexible",
    maxCapacity: 6,
    minCapacity: 2,
    included: ["60-minute escape room session", "Game master support", "Locker for belongings"],
    notIncluded: ["Food and drinks", "Gratuities"],
    availableDates: ["Thu 12 Jun", "Fri 13 Jun", "Sat 14 Jun", "Sun 15 Jun"],
    availableTimes: ["3:00 PM", "4:30 PM", "6:00 PM", "7:30 PM"],
    durationMinutes: 90,
  },
  {
    id: "pkg_e5",
    experienceId: "e5",
    name: "Entrepreneur Brunch",
    description: "A curated networking brunch for ambitious couples — connect, share ideas and build your South London network over a delicious weekend brunch.",
    priceAmount: 25,
    pricingType: "per_person",
    cancellationPolicy: "non_refundable",
    maxCapacity: 24,
    minCapacity: 4,
    included: ["Brunch (main + pastry basket)", "Tea, coffee & juice", "Structured networking session", "Event programme"],
    notIncluded: ["Alcoholic drinks", "Gratuities"],
    availableDates: ["Sun 15 Jun", "Sun 22 Jun", "Sun 29 Jun"],
    availableTimes: ["10:00 AM", "11:30 AM"],
    durationMinutes: 120,
  },
  {
    id: "pkg_e6",
    experienceId: "e6",
    name: "Outdoor Cinema Date",
    description: "Settle into a deckchair under the stars at Battersea Park for a classic film screening with your favourite couple friends.",
    priceAmount: 22,
    pricingType: "per_person",
    cancellationPolicy: "flexible",
    maxCapacity: 40,
    minCapacity: 2,
    included: ["Deckchair seating", "Blanket hire", "Welcome popcorn"],
    notIncluded: ["Food and drinks beyond popcorn", "Gratuities"],
    availableDates: ["Fri 13 Jun", "Sat 14 Jun", "Fri 20 Jun", "Sat 21 Jun"],
    availableTimes: ["8:30 PM"],
    durationMinutes: 180,
  },
  {
    id: "pkg_e7",
    experienceId: "e7",
    name: "Cocktail Masterclass",
    description: "Learn to mix three classic cocktails with a professional mixologist. Shake, muddle, and sip your way through an unforgettable evening — each couple leaves with their own cocktail kit.",
    priceAmount: 65,
    pricingType: "per_couple",
    cancellationPolicy: "standard",
    maxCapacity: 16,
    minCapacity: 4,
    included: ["3 cocktail recipes", "All spirits and mixers", "Branded cocktail kit to keep", "Recipe card to take home"],
    notIncluded: ["Additional drinks", "Gratuities"],
    availableDates: ["Thu 12 Jun", "Fri 13 Jun", "Thu 19 Jun", "Fri 20 Jun"],
    availableTimes: ["7:00 PM", "8:30 PM"],
    durationMinutes: 150,
  },
  {
    id: "pkg_e8",
    experienceId: "e8",
    name: "Games Night Extravaganza",
    description: "Access to 500+ board games, card games, and party games. Whether you're competitive strategists or laid-back players, there's something for everyone across an epic social evening.",
    priceAmount: 18,
    pricingType: "per_person",
    cancellationPolicy: "flexible",
    maxCapacity: 8,
    minCapacity: 2,
    included: ["3-hour table reservation", "Entry & full games library access", "Welcome soft drink"],
    notIncluded: ["Food and drinks beyond welcome drink", "Gratuities"],
    availableDates: ["Thu 12 Jun", "Fri 13 Jun", "Sat 14 Jun", "Sun 15 Jun"],
    availableTimes: ["5:00 PM", "7:00 PM", "9:00 PM"],
    durationMinutes: 180,
  },
];

export const CANCELLATION_POLICY_TEXT: Record<CancellationPolicy, { label: string; detail: string; color: string }> = {
  flexible: {
    label: "Flexible",
    detail: "Full refund if cancelled 48+ hours before the experience.",
    color: "#34C759",
  },
  standard: {
    label: "Standard",
    detail: "50% refund if cancelled 24+ hours before. No refund within 24 hours.",
    color: "#FF9500",
  },
  non_refundable: {
    label: "Non-Refundable",
    detail: "No refund after booking confirmation.",
    color: "#FF3B30",
  },
};

export const BOOKING_STATUS_META: Record<BookingStatus, { label: string; color: string; emoji: string }> = {
  pending:        { label: "Pending",                     color: "#FF9500", emoji: "🟡" },
  awaiting_venue: { label: "Awaiting Venue Confirmation", color: "#4A90E2", emoji: "🟠" },
  confirmed:      { label: "Confirmed",                   color: "#34C759", emoji: "🟢" },
  completed:      { label: "Completed",                   color: "#6C3BFF", emoji: "🔵" },
  cancelled:      { label: "Cancelled",                   color: "#FF3B30", emoji: "🔴" },
  refunded:       { label: "Refunded",                    color: "#8E8E93", emoji: "⚫" },
};

export const MOCK_BOOKINGS: Booking[] = [
  {
    id: "b1",
    bookingRef: "DDXK72A",
    experienceId: "e1",
    experienceName: "Rooftop Cocktail Experience",
    venueName: "Sky Garden Bar",
    packageId: "pkg_e1",
    packageName: "Cocktails & Connections",
    date: "Fri 20 Jun",
    time: "7:30 PM",
    attendees: 2,
    totalAmount: 45,
    pricingType: "per_couple",
    paymentMethod: "card",
    status: "confirmed",
    cancellationPolicy: "flexible",
    splitPayment: false,
    participants: [],
    specialNotes: "",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "b2",
    bookingRef: "DDMN38B",
    experienceId: "e3",
    experienceName: "Neon Bowling Night",
    venueName: "Strike Lanes",
    packageId: "pkg_e3",
    packageName: "Neon Bowling Night",
    date: "Sat 14 Jun",
    time: "7:00 PM",
    attendees: 4,
    totalAmount: 70,
    pricingType: "per_couple",
    paymentMethod: "apple_pay",
    status: "completed",
    cancellationPolicy: "flexible",
    splitPayment: true,
    participants: [
      { coupleId: "c1", names: "Marcus & Sofia", amountDue: 35, amountPaid: 35, status: "paid" },
    ],
    specialNotes: "Birthday celebration",
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
];
