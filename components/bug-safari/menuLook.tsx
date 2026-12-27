import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";
import { bugDisplay, bugHand } from "./fonts";

/** The picture is taped into the notebook. */
function Tape() {
  return (
    <span
      aria-hidden="true"
      className="bs-tape pointer-events-none absolute top-[calc(env(safe-area-inset-top)+0.5rem)] left-1/2 h-7 w-28 -translate-x-1/2 -rotate-3"
    />
  );
}

const INK = "border-[3px] border-[#26331f]";

/** A page of the ranger's notebook: paper, ink outlines, chunky letters. */
export const BUG_SAFARI_MENU: GameMenuLook = {
  slug: "bug-safari",
  version: BUG_SAFARI_VERSION,
  fonts: `${bugDisplay.variable} ${bugHand.variable}`,
  page: "bs-sheet font-[family-name:var(--font-bug-hand),ui-rounded,system-ui,sans-serif] text-xl text-[#26331f] [font-synthesis:none]",
  panel:
    "border-l-[3px] border-[#26331f] shadow-[-10px_0_30px_rgba(20,32,15,.45)]",
  enter: "gm-spring",
  backdrop: "bg-[#14200f]/60",
  fade: "border-b-[3px] border-[#26331f] bg-[linear-gradient(to_top,rgba(20,32,15,.75),transparent_65%)]",
  title: "bs-display text-5xl text-[#fff8e4] [text-shadow:0_3px_0_#26331f]",
  release: "bs-display text-[1.7rem] leading-tight text-[#c24a18]",
  trigger: `size-16 rounded-[46%_54%_50%_50%/52%_48%_54%_46%] ${INK} bg-[#fbf3dc] text-[#26331f] shadow-[0_5px_0_#26331f] transition-[transform,box-shadow] duration-75 active:translate-y-[4px] active:shadow-[0_1px_0_#26331f] pointer-events-auto`,
  close: `rounded-[46%_54%_50%_50%/52%_48%_54%_46%] ${INK} bg-[#fbf3dc] text-[#26331f] active:translate-y-[2px]`,
  label: "bs-display text-2xl text-[#c24a18]",
  group: `rounded-[16px_24px_14px_26px] ${INK} bg-[#fffdf3]`,
  row: "min-h-16 border-dashed border-[#cfc39a] text-[1.35rem] [&:not(:last-child)]:border-b-2",
  icon: "text-[#e8642c]",
  small: "text-lg leading-tight text-[#6b6a4c]",
  trackOn: "rounded-full bg-[#4c7d3a]",
  trackOff: "rounded-full bg-[#cfc39a]",
  knobOn: "rounded-full bg-white shadow",
  knobOff: "rounded-full bg-white shadow",
  cover: `overflow-hidden rounded-[14px_20px_12px_18px] ${INK} bg-[#fffdf3] shadow-[0_4px_0_#26331f] active:translate-y-[3px] active:shadow-none`,
  home: "text-lg text-[#6b6a4c]",
  focus:
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400",
  ornament: <Tape />,
};
