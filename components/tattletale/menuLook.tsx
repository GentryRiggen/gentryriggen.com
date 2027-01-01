import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { tattleDisplay, tattleText } from "./fonts";
import { DISPLAY, FOCUS } from "./ui/style";

/** The site's menu as the night outside Gran's house, with her lamp on. */
export const TATTLETALE_MENU: GameMenuLook = {
  slug: "tattletale",
  name: "Tattletale",
  version: TATTLETALE_VERSION,
  fonts: `${tattleDisplay.variable} ${tattleText.variable}`,
  page: "bg-[linear-gradient(180deg,#1d2440,#11162a)] font-[family-name:var(--font-tattle-text),Georgia,serif] text-lg font-semibold text-[#fbf0d9]",
  panel: "shadow-[-30px_0_80px_rgba(5,7,16,.55)]",
  backdrop: "bg-[#080b18]/55",
  fade: "bg-[linear-gradient(to_top,#1d2440,rgba(29,36,64,0)_70%)]",
  title: `pb-1 text-5xl text-[#fbf0d9] short:text-4xl ${DISPLAY}`,
  release: `text-3xl text-[#fbf0d9] ${DISPLAY}`,
  trigger:
    "pointer-events-auto size-12 rounded-full text-[#fbf0d9] drop-shadow-[0_0_6px_rgba(8,10,20,.9)] transition-transform active:scale-95 short:size-11",
  close:
    "rounded-full text-[#fbf0d9] drop-shadow-[0_0_6px_rgba(8,10,20,.9)] transition-transform active:scale-95",
  label: "px-1 text-base text-[#fbf0d9]/65",
  group: "overflow-hidden rounded-2xl bg-[#fbf0d9]/[.06]",
  row: "min-h-14 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-[#fbf0d9]/10 active:bg-[#fbf0d9]/10",
  icon: "text-[#ffcf7a]",
  small: "text-base text-[#fbf0d9]/65",
  trackOn: "rounded-full bg-[#ffb64a]",
  trackOff: "rounded-full bg-[#fbf0d9]/20",
  knobOn: "rounded-full bg-[#1d2440]",
  knobOff: "rounded-full bg-[#fbf0d9]",
  cover: "overflow-hidden rounded-xl bg-[#fbf0d9]/[.06]",
  home: "text-base text-[#fbf0d9]/65",
  danger: "text-[#ffa48c]",
  focus: FOCUS,
};
