export {
  SAFE_BOTTOM,
  SAFE_INSETS,
  SAFE_SIDES,
  SAFE_TOP,
} from "@/lib/game-kit/safeArea";

/** The display font (Cinzel), set by the Broadside shell. */
export const DISPLAY = "font-[family-name:var(--font-bs-display)]";

/** Night sea: the icon's navy, deepening to the edges. */
export const SEA_BG =
  "bg-[radial-gradient(ellipse_at_50%_35%,#1f4a73_0%,#0a1726_70%)] text-[#f3e6c4]";

/** A brass-framed button. */
export const BRASS_BUTTON =
  "touch-manipulation rounded-2xl border-2 border-[#f6d77a] bg-gradient-to-b from-[#e8b84a] to-[#b07a22] text-[#1c1407] shadow-[0_4px_0_#6e4a12,0_10px_24px_rgba(0,0,0,.45)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_#6e4a12] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#9cc7ef]";
