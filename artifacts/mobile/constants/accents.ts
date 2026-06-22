// Multicolour brand accent palette.
// Used to reintroduce colour variety across icons, buttons and boxes
// while keeping purple as the primary brand anchor.

export interface Accent {
  solid: string; // strong colour for icons / text / buttons
  soft: string; // deep-tinted surface for boxes
  border: string; // matching border colour
  on: string; // contrast-safe foreground when placed on top of `solid`
}

const DARK = "#15101F";
const WHITE = "#FFFFFF";

export const ACCENTS: Accent[] = [
  { solid: "#6C3BFF", soft: "#DDD0F7", border: "rgba(108,59,255,0.34)", on: WHITE }, // purple
  { solid: "#4A90E2", soft: "#D6E4F7", border: "rgba(74,144,226,0.34)", on: WHITE }, // blue
  { solid: "#FF8C42", soft: "#FFE2CC", border: "rgba(255,140,66,0.36)", on: DARK }, // orange
  { solid: "#34C759", soft: "#D2F0DB", border: "rgba(52,199,89,0.34)", on: DARK }, // green
  { solid: "#E0457B", soft: "#FBD7E4", border: "rgba(224,69,123,0.32)", on: WHITE }, // pink
];

export const PURPLE = ACCENTS[0];
export const BLUE = ACCENTS[1];
export const ORANGE = ACCENTS[2];
export const GREEN = ACCENTS[3];
export const PINK = ACCENTS[4];

/** Deterministic accent for a given index (cycles through the palette). */
export function accentAt(index: number): Accent {
  return ACCENTS[((index % ACCENTS.length) + ACCENTS.length) % ACCENTS.length];
}
