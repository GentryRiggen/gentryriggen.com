import type { KidColor } from "@/lib/quiz/api";

export const DISPLAY = "font-[family-name:var(--font-dunno-display)]";
export const READING = "font-[family-name:var(--font-dunno-reading)]";

/** What Dunno wrote himself. Never anything to be read alone. */
export const HAND = "font-[family-name:var(--font-dunno-hand)]";

/**
 * Words from the function, with the one kind of apostrophe there is on the
 * screen. Only for showing: what is sent, said and compared stays as it came.
 */
export const shown = (text: string) => text.replace(/'/g, "’");

/** What isn't being read steps back, so that the eye goes to what is. */
export const resting = (isResting: boolean) =>
  `transition-opacity duration-300 ${isResting ? "opacity-40" : ""}`;

/** Every button gives a little under a finger. */
const PRESS =
  "touch-manipulation transition-transform duration-100 active:translate-y-0.5 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-dunno-ink";

export const SLAB = `${DISPLAY} ${PRESS}`;

/** From the edges of the screen, and out of the way of a notch. */
export const EDGES =
  "px-[max(1.25rem,env(safe-area-inset-left))] sm:px-[max(2.25rem,env(safe-area-inset-left))]";

/** Dark ink is easy to read on every one of them. */
export const KID_FILL: Record<KidColor, string> = {
  red: "bg-[#f58a7c]",
  orange: "bg-[#f9ab66]",
  yellow: "bg-[#ffd75e]",
  green: "bg-[#93cf74]",
  teal: "bg-[#5fc9be]",
  blue: "bg-[#8abdf3]",
  purple: "bg-[#bfa5f3]",
  pink: "bg-[#f7a6cb]",
};

/** The same colours for something drawn. */
export const KID_PEN: Record<KidColor, string> = {
  red: "fill-[#f58a7c]",
  orange: "fill-[#f9ab66]",
  yellow: "fill-[#ffd75e]",
  green: "fill-[#93cf74]",
  teal: "fill-[#5fc9be]",
  blue: "fill-[#8abdf3]",
  purple: "fill-[#bfa5f3]",
  pink: "fill-[#f7a6cb]",
};
