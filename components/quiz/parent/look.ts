// The children's plain surfaces with no child's color on them, and amber only where something waits for the grown-up.

export const PAGE =
  "bg-[#f2f5f9] text-dunno-ink dark:bg-[#0d131c] dark:text-[#e9eef6]";
/**
 * The same, on what is behind the page: iOS shows it when the page is pulled
 * past its end, and round the edges. "!" because globals.css paints it too.
 */
export const BEHIND = ["bg-[#f2f5f9]!", "dark:bg-[#0d131c]!"];
/** Out to both edges of the screen, from inside SAFE_SIDES. */
export const BLEED =
  "ml-[calc(-1*max(1rem,env(safe-area-inset-left)))] mr-[calc(-1*max(1rem,env(safe-area-inset-right)))]";
export const CARD = "rounded-2xl bg-dunno-page dark:bg-[#1a222e]";
export const SOFT = "text-dunno-soft dark:text-[#a4b0c0]";
/** For a child's name: 30 letters, and there may be no space to break at. */
export const NAME = "wrap-anywhere";
export const LINE = "border-dunno-ink/15 dark:border-white/15";
/** Something here waits for them. */
export const NEEDS =
  "bg-[#ffe9ad] text-dunno-ink dark:bg-[#4a3d14] dark:text-[#fdeec0]";
/** Something a child may have been telling them. Never the same as the above. */
export const WORRY =
  "bg-[#ffdcd3] text-dunno-ink dark:bg-[#55281f] dark:text-[#ffe4dc]";
/** Seen to, and as big as it was. */
export const SETTLED = "bg-dunno-ink/5 dark:bg-white/8";
export const DANGER = "text-[#a02a2e] dark:text-[#ffaea8]";

const FOCUS =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current";
const BUTTON = `inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-full px-5 font-semibold disabled:opacity-50 ${FOCUS}`;

export const MAIN_BUTTON = `${BUTTON} bg-dunno-ink text-white dark:bg-[#e9eef6] dark:text-dunno-ink`;
/** Where the main one was, with nothing left to press. */
export const LOOKED_AT = `${BUTTON} cursor-default pl-0!`;
export const SIDE_BUTTON = `${BUTTON} bg-dunno-ink/8 dark:bg-white/12`;
export const DANGER_BUTTON = `${BUTTON} bg-[#a02a2e] text-white dark:bg-[#ffaea8] dark:text-[#3a0d0f]`;
/** Words to press, still as tall as a finger. */
export const TEXT_BUTTON = `inline-flex min-h-11 touch-manipulation items-center gap-1.5 rounded-lg font-semibold underline decoration-1 underline-offset-4 disabled:opacity-50 ${FOCUS}`;

/** Only an icon in it, so it needs a label. */
export const ROUND_BUTTON = `inline-flex size-11 touch-manipulation items-center justify-center rounded-full bg-dunno-ink/8 disabled:opacity-35 dark:bg-white/12 ${FOCUS}`;
/** A few words on a colour: NEEDS, WORRY or SETTLED. */
export const PILL =
  "inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold";

/** 16px or more, or iOS zooms in on it. */
export const FIELD = `min-h-11 w-full rounded-xl border bg-white px-3 text-base text-dunno-ink dark:bg-[#0d131c] dark:text-[#e9eef6] ${LINE} ${FOCUS}`;
