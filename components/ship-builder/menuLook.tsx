import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { SHIP_BUILDER_VERSION } from "@/lib/ship-builder/version";

/** A liner's profile, drawn on the plan with her length marked. */
function PlanDrawing() {
  return (
    <svg
      viewBox="0 0 220 74"
      fill="none"
      stroke="#bfe0ff"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pointer-events-none absolute right-3 bottom-2 h-[3.4rem] opacity-90 max-[24rem]:hidden"
    >
      <path d="M8 38h204l-9 17H24z" />
      <path d="M38 38v-7h140v7M52 31v-6h104v6" />
      <path d="m64 25 3-15h9l-3 15M88 25l3-15h9l-3 15M112 25l3-15h9l-3 15M136 25l3-15h9l-3 15" />
      <path d="M26 38V12M192 38V12" />
      <path d="M8 60v10M212 60v10M8 65h204" strokeDasharray="5 3" />
    </svg>
  );
}

const LINE = "border-[#9fd0ff]/45";

/** The shipyard's blueprint: white lines on blue paper. */
export const SHIP_BUILDER_MENU: GameMenuLook = {
  slug: "ship-builder",
  version: SHIP_BUILDER_VERSION,
  page: "bg-[#123f6b] bg-[linear-gradient(rgba(159,208,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(159,208,255,.12)_1px,transparent_1px)] bg-[size:20px_20px] text-base font-medium text-[#eaf5ff] dark:bg-[#0b2743]",
  panel: `border-l ${LINE} shadow-[-14px_0_40px_rgba(6,24,44,.5)]`,
  backdrop: "bg-[#06182c]/55",
  fade: `border-b ${LINE} bg-[linear-gradient(to_top,rgba(18,63,107,.96)_12%,rgba(18,63,107,.72)_45%,rgba(18,63,107,.1))] dark:bg-[linear-gradient(to_top,rgba(11,39,67,.96)_12%,rgba(11,39,67,.72)_45%,rgba(11,39,67,.1))]`,
  title: "font-mono text-2xl font-semibold tracking-tight text-white",
  release: "text-xl font-semibold text-white",
  trigger:
    "size-11 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
  close: `rounded-md border ${LINE} bg-[#0b2743]/85 text-white hover:bg-[#0b2743]`,
  label: "font-mono text-sm font-medium text-[#9fd0ff]",
  group: `overflow-hidden rounded-md border ${LINE} bg-[#0b2743]/55`,
  row: `hover:bg-white/5 active:bg-white/10 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-dashed [&:not(:last-child)]:border-[#9fd0ff]/30`,
  icon: "text-[#9fd0ff] [stroke-width:1.6]",
  small: "font-mono text-sm font-normal text-[#bfe0ff]",
  trackOn: "rounded-md bg-[#eaf5ff]",
  trackOff: "rounded-md bg-transparent ring-1 ring-[#9fd0ff]/60 ring-inset",
  knobOn: "rounded-[4px] bg-[#123f6b]",
  knobOff: "rounded-[4px] bg-[#9fd0ff]/70",
  cover: `overflow-hidden rounded-md border ${LINE} bg-[#0b2743] hover:border-white`,
  home: "font-mono text-sm text-[#bfe0ff] hover:text-white",
  focus:
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
  ornament: <PlanDrawing />,
};
