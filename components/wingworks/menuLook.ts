import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";
import { GLASS_BUTTON } from "./look/palette";

/** Frosted glass at golden hour, with the plane's orange. */
export const WINGWORKS_MENU: GameMenuLook = {
  slug: "wingworks",
  version: WINGWORKS_VERSION,
  page: "bg-[linear-gradient(180deg,#fff6ea_0%,#eef4fb_60%,#dfeaf6_100%)] text-base font-medium tracking-tight text-slate-800",
  panel:
    "ring-1 ring-white/70 shadow-[-16px_0_48px_rgba(20,40,70,.28)] sm:rounded-l-[28px]",
  backdrop: "bg-[#20344f]/30 backdrop-blur-[3px]",
  fade: "bg-[linear-gradient(to_top,#fff6ea,rgba(255,246,234,.55)_28%,transparent_62%)]",
  title: "text-3xl font-semibold tracking-tight text-slate-800",
  release: "text-xl font-semibold tracking-tight text-slate-900",
  trigger: `${GLASS_BUTTON} size-12 rounded-full`,
  close: `${GLASS_BUTTON} rounded-full`,
  label: "text-[13px] font-semibold text-slate-500",
  group:
    "overflow-hidden rounded-2xl bg-white/75 shadow-[0_6px_24px_rgba(20,40,70,.08)] ring-1 ring-white",
  row: "transition-colors hover:bg-white active:bg-slate-900/5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-slate-900/5",
  icon: "text-[#2f7fd8]",
  small: "text-[13px] font-medium text-slate-500",
  trackOn: "rounded-full bg-[#ff7a3d]",
  trackOff: "rounded-full bg-slate-300",
  knobOn: "rounded-full bg-white shadow-md",
  knobOff: "rounded-full bg-white shadow-md",
  cover:
    "overflow-hidden rounded-2xl bg-white/80 shadow-[0_6px_18px_rgba(20,40,70,.14)] ring-1 ring-white transition active:scale-95",
  home: "text-sm font-semibold text-slate-500 hover:text-slate-800",
  focus:
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
};
