import { KID_COLORS, type KidColor } from "./api";

// A child has one color, and it goes all through their
// screens. What each one looks like is in app/globals.css, under [data-ink].

/** What they are called where they pick one, and on the grown-up's page. */
export const INK_NAMES: Record<KidColor, string> = {
  red: "Tomato",
  orange: "Tangerine",
  yellow: "Gold",
  green: "Grass",
  teal: "Lagoon",
  blue: "Ocean",
  midnight: "Midnight",
  purple: "Grape",
  pink: "Bubblegum",
};

/** What he is in with nobody there, or in a colour we have never heard of. */
export const USUAL_INK: KidColor = "midnight";

export const inkOf = (color: unknown): KidColor =>
  KID_COLORS.find((one) => one === color) ?? USUAL_INK;
