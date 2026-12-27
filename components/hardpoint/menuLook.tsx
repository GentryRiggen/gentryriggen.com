import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { hpBody, hpDisplay } from "./fonts";
import { DANGER_BUTTON, FOCUS, MUTED } from "./menu/look";
import { DISPLAY, THIN } from "./styles";

/** One hairline of the faction's light, under the picture. */
function Hairline() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-0 bottom-0 left-5 h-px bg-[linear-gradient(to_right,var(--hp-neon,#f2c14e),transparent)] shadow-[0_0_10px_var(--hp-neon,#f2c14e)]"
    />
  );
}

/** Smoked glass, hairlines, and the faction's light (`--hp-neon`). */
export const HARDPOINT_MENU: GameMenuLook = {
  slug: "hardpoint",
  version: HARDPOINT_VERSION,
  fonts: `${hpDisplay.variable} ${hpBody.variable}`,
  page: "bg-[#0a1017] font-[family-name:var(--font-hp-body)] text-base text-[#eef2f7]",
  panel: "border-l border-white/15 shadow-[-20px_0_60px_rgba(0,0,0,.6)]",
  backdrop: "bg-[#05080c]/60 backdrop-blur-sm",
  fade: "bg-[linear-gradient(to_top,#0a1017,rgba(10,16,23,.5)_45%,rgba(10,16,23,.15))]",
  title: `${THIN} text-[1.7rem] tracking-[.22em] text-white`,
  release: `${DISPLAY} text-3xl leading-none font-bold`,
  trigger:
    "size-11 rounded-[4px] text-white transition-colors active:bg-white/10 hp-big:size-14",
  close:
    "rounded-[4px] border border-white/20 bg-[#0a1017]/60 text-white backdrop-blur-sm active:bg-white/10",
  label: `${DISPLAY} text-xl font-semibold ${MUTED}`,
  group: "border-y border-white/15",
  row: "px-1 transition-colors active:bg-white/5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-white/10",
  icon: "text-[#a9b4c2] [stroke-width:1.5]",
  small: `text-sm ${MUTED}`,
  trackOn: "rounded-[4px] bg-[var(--hp-neon,#f2c14e)]",
  trackOff: "rounded-[4px] bg-white/10 ring-1 ring-white/20 ring-inset",
  knobOn: "rounded-[2px] bg-[#0b1118]",
  knobOff: "rounded-[2px] bg-[#a9b4c2]",
  cover:
    "overflow-hidden rounded-[4px] border border-white/15 bg-white/5 transition-opacity active:opacity-70",
  home: `text-sm ${MUTED}`,
  danger: `${DANGER_BUTTON} text-xl`,
  focus: FOCUS,
  ornament: <Hairline />,
};
