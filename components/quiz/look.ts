import type { KidColor } from "@/lib/quiz/api";

export const DISPLAY = "font-[family-name:var(--font-dunno-display)]";
export const READING = "font-[family-name:var(--font-dunno-reading)]";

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

export const BIG_BUTTON = `${DISPLAY} ${PRESS} min-h-20 rounded-3xl bg-dunno-ink px-10 text-3xl font-bold text-white`;

export const QUIET_BUTTON = `${DISPLAY} ${PRESS} inline-flex min-h-12 items-center gap-2 rounded-full bg-dunno-shade px-4 text-lg sm:min-h-14 sm:gap-2.5 sm:px-5 sm:text-xl font-semibold text-dunno-ink`;

export const SLAB = `${DISPLAY} ${PRESS}`;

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
