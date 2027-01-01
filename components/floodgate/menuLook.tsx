import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { floodDisplay, floodText } from "./fonts";
import { CREAM, DISPLAY, FOCUS, GLASS, PRESS } from "./ui/hud/kit/look";

/** The site's menu in smoked glass: cream words, thin lines, a little brass. */
export const FLOODGATE_MENU: GameMenuLook = {
  slug: "floodgate",
  version: FLOODGATE_VERSION,
  fonts: `${floodDisplay.variable} ${floodText.variable}`,
  page: "bg-[linear-gradient(180deg,#1c2124,#121517)] font-[family-name:var(--font-flood-text),system-ui,sans-serif] text-lg font-semibold text-[#f4eee0]",
  panel: "shadow-[inset_1px_0_0_rgba(255,255,255,.12)]",
  backdrop: "bg-[#080a0c]/55",
  fade: "bg-[linear-gradient(to_top,#1c2124,rgba(28,33,36,0)_75%)]",
  title: `pb-1 text-5xl text-[#f4eee0] short:text-4xl ${DISPLAY}`,
  release: `text-3xl text-[#f4eee0] ${DISPLAY}`,
  // On a phone it is drawn smaller than the finger's room for it.
  trigger: `pointer-events-auto size-11 rounded-full border-4 border-transparent bg-clip-padding sm:size-12 sm:border-0 short:size-11 short:border-4 ${GLASS} ${PRESS}`,
  close: `rounded-full ${CREAM} ${PRESS}`,
  label: "px-1 text-base text-[#f4eee0]/65",
  group: "overflow-hidden rounded-2xl bg-[#f4eee0]/[.06]",
  row: "min-h-14 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-[#f4eee0]/10 active:bg-[#f4eee0]/10",
  icon: "text-[#f4eee0]/75",
  small: "text-base text-[#f4eee0]/65",
  trackOn: "rounded-full bg-[#d9ab52]",
  trackOff: "rounded-full bg-[#f4eee0]/20",
  knobOn: "rounded-full bg-[#15181a]",
  knobOff: "rounded-full bg-[#f4eee0]",
  cover: "overflow-hidden rounded-xl bg-[#f4eee0]/[.06]",
  home: "text-base text-[#f4eee0]/65",
  danger: "text-[#f0a48f]",
  focus: FOCUS,
};
