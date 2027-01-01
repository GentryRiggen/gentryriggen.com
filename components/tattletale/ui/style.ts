/** What the words and buttons share: cream on the night, and nothing boxed. */

export const DISPLAY =
  "font-[family-name:var(--font-tattle-display),Georgia,serif] font-black tracking-[-0.01em]";
export const TEXT =
  "font-[family-name:var(--font-tattle-text),Georgia,serif] font-semibold";
/** Words over a picture stay readable on snow and on lamplight. */
export const SHADE =
  "[text-shadow:0_1px_2px_rgba(8,10,20,.75),0_2px_18px_rgba(8,10,20,.65)]";
export const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffcf7a]";
const PRESS =
  "cursor-pointer touch-manipulation transition-transform duration-100 active:scale-95 motion-reduce:transition-none";
/** The one thing to press. */
export const MAIN = `pointer-events-auto inline-flex min-h-13 items-center justify-center rounded-full bg-[#fbf0d9] px-9 text-2xl text-[#2c1a16] shadow-[0_6px_30px_rgba(8,10,20,.45)] hover:bg-white short:min-h-11 short:px-7 short:text-xl ${DISPLAY} ${PRESS} ${FOCUS}`;
/** Anything else: only words. */
export const QUIET = `pointer-events-auto inline-flex min-h-13 items-center justify-center px-4 text-xl text-[#fbf0d9] hover:text-white short:min-h-11 short:text-lg ${TEXT} ${SHADE} ${PRESS} ${FOCUS}`;
