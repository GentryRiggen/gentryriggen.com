import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { EVER_ONWARD_VERSION } from "@/lib/ever-onward/version";
import { pixelClass, pixelFont } from "./game/retro/retroStyles";
import { retroFocusClass, retroHeadingClass } from "./start/retroStyles";

/** A step-edged hill with a lamp on it, in the drawer's own dark. */
function PixelShore() {
  return (
    <svg
      viewBox="0 0 100 16"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-8 w-full"
    >
      <path
        d="M0 16v-3h8v-2h10v2h16v1h22v-2h8v-3h6V6h12v3h6v3h12v4z"
        fill="#0b1233"
      />
      <path d="M74 1h4v5h-4z" fill="#fcd34d" />
      <path d="M75 2h2v2h-2z" fill="#fffbeb" />
    </svg>
  );
}

/** An arcade cabinet at night: pixels, amber and square corners. */
export const EVER_ONWARD_MENU: GameMenuLook = {
  slug: "ever-onward",
  version: EVER_ONWARD_VERSION,
  fonts: pixelFont.variable,
  page: "bg-[#0b1233] font-mono text-base text-amber-50",
  panel: "border-l-4 border-amber-500 shadow-[-6px_0_0_#78350f]",
  enter: "gm-steps",
  backdrop: "bg-[#02030a]/75",
  fade: "bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_2px,rgba(0,0,0,.28)_2px,rgba(0,0,0,.28)_3px),linear-gradient(to_top,rgba(2,3,10,.85),transparent_75%)]",
  title: `${pixelClass} pb-6 text-xl ${retroHeadingClass}`,
  release: `${pixelClass} text-sm leading-relaxed text-amber-300`,
  trigger:
    "size-12 border-2 border-amber-500/70 bg-slate-950/70 text-amber-200 hover:border-amber-300 [&_svg]:[shape-rendering:crispEdges] [&_svg]:[stroke-linecap:butt] [&_svg]:[stroke-width:3]",
  close:
    "border-2 border-amber-400 bg-slate-950 text-amber-200 [&_svg]:[stroke-linecap:butt] [&_svg]:[stroke-width:3] active:translate-y-0.5",
  label: `${pixelClass} text-[10px] text-cyan-200`,
  group: "border-4 border-slate-600 bg-[#02030a]/60 shadow-[4px_4px_0_#02030a]",
  row: "hover:bg-amber-950/50 active:bg-amber-900/50 [&:not(:last-child)]:border-b-2 [&:not(:last-child)]:border-slate-700",
  icon: "text-amber-300 [stroke-linecap:butt] [stroke-linejoin:miter]",
  small: "font-mono text-sm text-slate-300",
  trackOn: "bg-amber-500",
  trackOff: "bg-slate-700",
  knobOn: "bg-amber-50",
  knobOff: "bg-slate-400",
  cover:
    "border-4 border-slate-600 bg-[#02030a] text-amber-50 hover:border-amber-400 active:translate-y-0.5 [&_img]:[image-rendering:pixelated]",
  home: "font-mono text-sm text-slate-300 hover:text-amber-200",
  focus: retroFocusClass,
  ornament: <PixelShore />,
};
