export {
  SAFE_BOTTOM,
  SAFE_INSETS,
  SAFE_SIDES,
  SAFE_TOP,
} from "@/lib/game-kit/safeArea";

/** The display font (Saira Extra Condensed), set by the Hardpoint shell. */
export const DISPLAY = "font-[family-name:var(--font-hp-display)]";

/**
 * Every screen's base (0.66.0, the Reset): a deep blue-grey under the
 * faction's landscape (`ground/Ground.tsx`), soft white ink, the body font.
 */
export const HANGAR_BG =
  "bg-[#0b1118] text-[#eef2f7] font-[family-name:var(--font-hp-body)]";

/**
 * Smoked glass (the Reset): dark, see-through and softly blurred, over the
 * landscape. Panels, sheets, bars and the board's slots all use it.
 */
export const GLASS = "bg-[#0a1017]/60 backdrop-blur-md";

/**
 * Smoked glass behind a bar of buttons pinned to the bottom of a scrolling
 * screen (0.77.0): a pseudo-element reaching the screen's edges, so what
 * scrolls under the bar never shows beside or between the buttons. Only on
 * a screen taller than a landscape phone, where the buttons are pinned.
 */
export const PINNED_GLASS =
  "[@media(min-height:481px)]:before:absolute [@media(min-height:481px)]:before:inset-y-0 [@media(min-height:481px)]:before:left-1/2 [@media(min-height:481px)]:before:-z-10 [@media(min-height:481px)]:before:w-screen [@media(min-height:481px)]:before:-translate-x-1/2 [@media(min-height:481px)]:before:border-t [@media(min-height:481px)]:before:border-white/10 [@media(min-height:481px)]:before:bg-[#070b11]/70 [@media(min-height:481px)]:before:backdrop-blur-md [@media(min-height:481px)]:before:content-['']";

/** A full screen laid over the landscape: a thin smoked veil. */
export const SCREEN_VEIL = "bg-[#070b11]/55 backdrop-blur-[3px]";

/** The primary button: a flat fill in your faction's light. One a screen. */
export const AMBER_BUTTON =
  "touch-manipulation rounded-[4px] bg-[var(--hp-neon,#f2c14e)] text-[#071018] shadow-[0_0_18px_-4px_var(--hp-neon,#f2c14e)] transition-opacity active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1118]";

/** A quiet outlined button, beside a primary one: a pane of smoked glass. */
export const GHOST_BUTTON =
  "touch-manipulation rounded-[4px] border border-white/25 bg-[#0a1017]/45 backdrop-blur-sm font-semibold text-[#eef2f7] transition-colors active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

/** A panel: smoked glass with a hairline of light. */
export const PANEL =
  "rounded-[6px] border border-white/15 bg-[#0a1017]/60 backdrop-blur-md";

/**
 * Thin, wide, bright type (the Reset): the wordmark and the end of a battle
 * (VICTORY, WALKER DOWN). Capitals only here.
 */
export const THIN =
  "font-[family-name:var(--font-hp-body)] font-light uppercase";
