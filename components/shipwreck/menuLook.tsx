import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import { FOCUS } from "./ui/styles";

/** The sea, two waves deep: the menu is what lies under it. */
function Waterline() {
  return (
    <svg
      viewBox="0 0 400 40"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-10 w-full"
    >
      <path
        d="M0 14c34-12 66-12 100 0s66 12 100 0 66-12 100 0 66 12 100 0v26H0z"
        fill="#1d6d98"
        opacity=".75"
      />
      <path
        d="M0 26c25-9 42-9 67 0s42 9 67 0 42-9 67 0 42 9 66 0 42-9 67 0 42 9 66 0v14H0z"
        fill="#0b3a58"
      />
    </svg>
  );
}

/** Under the waterline: the sea gets darker the further down you read. */
export const SHIPWRECK_MENU: GameMenuLook = {
  slug: "shipwreck",
  version: SHIPWRECK_VERSION,
  page: "bg-[linear-gradient(180deg,#0b3a58_0%,#0b3a58_11rem,#072337_60%,#020617_100%)] text-base font-medium text-slate-100",
  panel: "shadow-[-18px_0_50px_rgba(2,6,23,.7)]",
  backdrop: "bg-slate-950/60",
  fade: "bg-[linear-gradient(to_top,rgba(2,6,23,.75),transparent_70%)]",
  title:
    "pb-6 text-3xl font-semibold tracking-wide text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.9)]",
  release: "text-xl font-semibold tracking-wide text-white",
  trigger:
    "size-12 rounded-full border border-white/25 bg-slate-900 text-sky-200 hover:bg-slate-800 active:scale-95",
  close:
    "rounded-full border border-white/30 bg-slate-950/70 text-white backdrop-blur-md active:scale-95",
  label: "text-sm font-semibold tracking-wide text-sky-200",
  group: "overflow-hidden rounded-2xl border border-sky-200/15 bg-slate-950/45",
  row: "hover:bg-white/5 active:bg-white/10 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-sky-200/10",
  icon: "text-sky-300",
  small: "text-sm font-normal text-sky-100/70",
  trackOn: "rounded-full bg-sky-500",
  trackOff: "rounded-full bg-slate-700",
  // Portholes: a brass ring round the glass.
  knobOn: "rounded-full border-[3px] border-amber-200 bg-sky-100",
  knobOff: "rounded-full border-[3px] border-slate-400 bg-slate-800",
  cover:
    "overflow-hidden rounded-2xl border border-sky-200/20 bg-slate-950/60 active:scale-95",
  home: "text-sm font-semibold text-sky-200/80 hover:text-white",
  focus: FOCUS,
  ornament: <Waterline />,
};
