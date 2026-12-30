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
