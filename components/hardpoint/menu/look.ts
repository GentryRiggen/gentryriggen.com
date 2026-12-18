import { DISPLAY } from "../styles";

/**
 * The menus' own shared classes (0.66.0, the Reset): what styles.ts
 * doesn't cover. Soft white headings, hairlines of light in place of
 * boxes, smoked glass, and the faction's light kept for edges, numbers and
 * the one primary button.
 */

/** Every control's keyboard focus. */
export const FOCUS =
  "focus-visible:outline-none! focus-visible:ring-2 focus-visible:ring-white";

/** A screen's or a sheet's heading. */
export const HEADING = `${DISPLAY} leading-none font-bold text-[#eef2f7]`;

/** A quiet text button ("All ranks", "Back"): no box. */
export const TEXT_BUTTON = `touch-manipulation rounded-[4px] text-[#c3cad4] transition-colors active:text-white ${FOCUS}`;

/** Wipes or gives up something: outlined, never filled. */
export const DANGER_BUTTON = `${DISPLAY} touch-manipulation rounded-[4px] border border-[#ff5a4e]/60 font-semibold text-[#ff8a80] transition-colors active:bg-[#ff5a4e]/15 ${FOCUS}`;

/** The dark behind a sheet or a question. */
export const BACKDROP =
  "fixed inset-0 z-50 flex justify-center bg-[#05080c]/60 backdrop-blur-sm";

/** A sheet or a question. */
export const SHEET =
  "rounded-[6px] border border-white/15 bg-[#0a1017]/80 backdrop-blur-md p-6 text-left";

/** Secondary text. */
export const MUTED = "text-[#a9b4c2]";
