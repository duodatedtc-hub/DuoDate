// Multicolour brand accent palette.
// Used to reintroduce colour variety across icons, buttons and boxes
// while keeping purple as the primary brand anchor.

export interface Accent {
  solid: string; // strong colour for icons / text / buttons
  soft: string; // deep-tinted surface for boxes
  border: string; // matching border colour
  on: string; // contrast-safe foreground when placed on top of `solid`
}

const DARK = "#000000";
const WHITE = "#FFFFFF";

export const ACCENTS: Accent[] = [
  { solid: "#4C29B3", soft: "#FFFFFF", border: "#000000", on: WHITE }, // purple
  { solid: "#34659E", soft: "#FFFFFF", border: "#000000", on: WHITE }, // blue
  { solid: "#B3622E", soft: "#FFFFFF", border: "#000000", on: WHITE }, // orange
  { solid: "#248B3E", soft: "#FFFFFF", border: "#000000", on: WHITE }, // green
  { solid: "#9D3056", soft: "#FFFFFF", border: "#000000", on: WHITE }, // pink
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
