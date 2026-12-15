import { DISPLAY } from "../styles";

/**
 * The menus' own shared classes (0.26.0, Blacklight): what styles.ts
 * doesn't cover. White headings, hairlines in place of boxes, and the
 * faction's neon kept for edges, numbers and the one primary button.
 */

/** Every control's keyboard focus. */
export const FOCUS =
  "focus-visible:outline-none! focus-visible:ring-2 focus-visible:ring-white";

/** A screen's or a sheet's heading. */
export const HEADING = `${DISPLAY} leading-none font-bold text-[#eef2f7]`;

/** A quiet text button ("All ranks", "Back"): no box. */
export const TEXT_BUTTON = `touch-manipulation rounded-[2px] text-[#c3cad4] transition-colors active:text-white ${FOCUS}`;

/** Wipes or gives up something: outlined, never filled. */
export const DANGER_BUTTON = `${DISPLAY} touch-manipulation rounded-[2px] border border-[#ff1f5a]/60 font-semibold text-[#ff5c86] transition-colors active:bg-[#ff1f5a]/15 ${FOCUS}`;

/** The dark behind a sheet or a question. */
export const BACKDROP = "fixed inset-0 z-50 flex justify-center bg-black/80";

/** A sheet or a question. */
export const SHEET =
  "rounded-[4px] border border-[#262b33] bg-[#08090c] p-6 text-left";

/** Secondary text. */
export const MUTED = "text-[#98a2b0]";
