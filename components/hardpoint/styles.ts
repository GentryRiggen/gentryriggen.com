export {
  SAFE_BOTTOM,
  SAFE_INSETS,
  SAFE_SIDES,
  SAFE_TOP,
} from "@/lib/game-kit/safeArea";

/** The display font (Chakra Petch), set by the Hardpoint shell. */
export const DISPLAY = "font-[family-name:var(--font-hp-display)]";

/** Hangar dark: the icon's gunmetal, deepening to the edges. */
export const HANGAR_BG =
  "bg-[radial-gradient(ellipse_at_50%_35%,#2a3a48_0%,#0b0f14_70%)] text-[#e6edf0]";

/** A hazard-amber button. */
export const AMBER_BUTTON =
  "touch-manipulation rounded-2xl border-2 border-[#ffd166] bg-gradient-to-b from-[#ffc145] to-[#d97706] text-[#1a1203] shadow-[0_4px_0_#7c4204,0_10px_24px_rgba(0,0,0,.5)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_#7c4204] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]";

/** A quiet outlined button, beside an amber one. */
export const GHOST_BUTTON =
  "touch-manipulation rounded-2xl border-2 border-[#7dd3fc]/60 font-semibold text-[#7dd3fc] transition-colors active:bg-[#7dd3fc]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]";

/** A steel panel. */
export const PANEL =
  "rounded-2xl border-2 border-[#334155] bg-[#1a232d]/90 shadow-[0_10px_30px_rgba(0,0,0,.45)]";
