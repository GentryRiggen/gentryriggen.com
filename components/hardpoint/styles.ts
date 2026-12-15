export {
  SAFE_BOTTOM,
  SAFE_INSETS,
  SAFE_SIDES,
  SAFE_TOP,
} from "@/lib/game-kit/safeArea";

/** The display font (Saira Extra Condensed), set by the Hardpoint shell. */
export const DISPLAY = "font-[family-name:var(--font-hp-display)]";

/** Every screen's ground (0.28.0): black, white ink, the body font. */
export const HANGAR_BG =
  "bg-black text-[#eef2f7] font-[family-name:var(--font-hp-body)]";

/** The primary button: a flat fill in your faction's neon. One a screen. */
export const AMBER_BUTTON =
  "touch-manipulation rounded-[2px] bg-[var(--hp-neon,#ffd400)] text-black transition-opacity active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

/** A quiet outlined button, beside a primary one. */
export const GHOST_BUTTON =
  "touch-manipulation rounded-[2px] border border-[#3a414c] font-semibold text-[#eef2f7] transition-colors active:bg-[#12151b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

/** A panel: near-black with a hairline. */
export const PANEL = "rounded-[4px] border border-[#262b33] bg-[#08090c]";
