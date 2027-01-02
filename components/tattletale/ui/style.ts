/**
 * What the words and buttons share: cream on the night, lamplight for what is
 * on, and nothing boxed. Lines are drawn, never bold; words under a picture
 * are all one size; whatever is on has a thread of light under it.
 */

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
export const MAIN = `pointer-events-auto inline-flex min-h-12 items-center justify-center rounded-full bg-[linear-gradient(180deg,#ffe2a3,#ffbf5e)] px-8 pb-0.5 text-2xl text-[#3a1d12] shadow-[0_0_34px_rgba(255,178,74,.38),0_3px_14px_rgba(8,10,20,.5)] hover:brightness-105 short:min-h-11 short:px-6 short:text-xl ${DISPLAY} ${PRESS} ${FOCUS}`;
/** Anything else: only words. */
export const QUIET = `pointer-events-auto inline-flex min-h-13 items-center justify-center px-4 text-xl text-[#fbf0d9] hover:text-white short:min-h-11 short:text-lg ${TEXT} ${SHADE} ${PRESS} ${FOCUS}`;
/** Over the picture, so that it is seen on snow too. */
export const GLOW = "drop-shadow-[0_0_4px_rgba(8,10,20,.9)]";
/** A drawn sign with its word under it: all of them are this size. */
export const KEY = `group relative flex h-14 w-15 flex-col items-center justify-center gap-1 text-[#fbf0d9] cursor-pointer touch-none select-none [-webkit-touch-callout:none] transition-[scale,color,opacity] duration-150 active:scale-90 motion-reduce:transition-none [&[hidden]]:hidden ${GLOW} ${FOCUS}`;
export const KEY_WORD = `text-[0.8125rem] leading-none whitespace-nowrap ${TEXT} ${SHADE}`;
/** The thread of light under what is on. */
export const THREAD =
  "absolute bottom-0 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-[#ffcf7a] shadow-[0_0_8px_1px_rgba(255,190,90,.75)]";
