/**
 * The look of everything drawn over the valley: smoked glass, cream lines, and
 * brass only for the gate's handle and what is chosen. No boxes round boxes.
 *
 * Colours: cream #f4eee0, ink #15181a, brass #d9ab52, water #7cc4dc.
 */

/** Dark and clear, with one hairline of light on top. */
export const GLASS =
  "bg-[linear-gradient(180deg,rgba(17,20,22,.58),rgba(12,14,16,.7))] text-[#f4eee0] shadow-[inset_0_1px_0_rgba(255,255,255,.26),inset_0_0_0_1px_rgba(255,255,255,.08)]";
/** Where a picture and words stand on it, over anything. */
export const DEEP_GLASS =
  "bg-[linear-gradient(180deg,rgba(17,20,22,.74),rgba(12,14,16,.86))] text-[#f4eee0] shadow-[inset_0_1px_0_rgba(255,255,255,.26),inset_0_0_0_1px_rgba(255,255,255,.08)]";
/** The one loud thing on a screen, and the tool in the hand. */
export const CREAM = "bg-[#f4eee0] text-[#15181a]";

/** Narrow capitals: a name, a number, one word. Never a whole sentence. */
export const DISPLAY =
  "font-[family-name:var(--font-flood-display),Impact,sans-serif] uppercase tracking-[0.05em] leading-none";

/** Four sizes are all there are over the valley. */
export const TYPE = {
  /** A count, what a thing is called. */
  small: "text-base leading-tight font-semibold fg-phone:text-sm",
  /** A line of news, a button. */
  line: "text-lg leading-tight font-semibold fg-phone:text-[15px]",
  /** Words that are said. */
  words: "text-2xl leading-snug font-semibold fg-phone:text-[15px]",
  name: `text-2xl fg-phone:text-lg ${DISPLAY}`,
} as const;

/** Free words over bright grass, black lava and white foam alike. */
export const LEGIBLE =
  "[text-shadow:0_0_3px_rgba(8,10,12,.85),0_1px_14px_rgba(8,10,12,.85)]";

export const FOCUS =
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#d9ab52]";
/** Answers under the finger, within a frame. */
export const PRESS =
  "touch-manipulation select-none transition-[opacity,transform] duration-200 ease-out active:scale-[.94] active:duration-0";

/** Goes to a third while a swipe passes near (`useSwipeNear`). */
export const FADES =
  "transition-opacity duration-200 data-[near=true]:opacity-30";

/** For what moves by itself in CSS: a short spring, a little past the end. */
export const SPRING =
  "duration-300 ease-[cubic-bezier(.3,1.45,.5,1)] motion-reduce:transition-none";
