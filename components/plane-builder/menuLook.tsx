import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { PLANE_BUILDER_VERSION } from "@/lib/plane-builder/version";
import { focusRingClass } from "./ui/styles";

/** Clouds along the bottom of the picture. */
function Clouds() {
  return (
    <svg
      viewBox="0 0 400 56"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-14 w-full"
    >
      <path
        className="fill-white/60 dark:fill-sky-900/70"
        d="M0 56V34c14-16 36-14 44 0 10-22 44-22 54 0 12-10 28-8 34 4 14-20 46-18 56 0 10-14 34-14 42 2 12-24 50-24 60 0 10-12 32-12 40 2 12-18 44-18 70 0v14z"
      />
      <path
        className="fill-sky-100 dark:fill-[#0b2239]"
        d="M0 56V48c18-14 40-12 50 0 14-16 42-14 52 0 12-10 34-10 44 0 14-14 44-14 56 0 12-12 38-12 50 0 14-14 42-14 54 0 12-10 34-10 46 0 14-10 34-10 48 0v8z"
      />
    </svg>
  );
}

/** Blue sky, white cards, coins of yellow; the night sky in the dark. */
export const PLANE_BUILDER_MENU: GameMenuLook = {
  slug: "plane-builder",
  version: PLANE_BUILDER_VERSION,
  page: "bg-[linear-gradient(180deg,#e0f2fe_0%,#e0f2fe_11rem,#7dd3fc_100%)] text-lg font-semibold text-sky-950 dark:bg-[linear-gradient(180deg,#0b2239_0%,#0b2239_11rem,#172554_100%)] dark:text-sky-50",
  panel: "shadow-[-14px_0_40px_rgba(8,47,73,.4)]",
  backdrop: "bg-sky-950/45",
  fade: "bg-[linear-gradient(to_top,rgba(12,74,110,.75),transparent_70%)]",
  title:
    "pb-8 text-3xl font-extrabold text-white [text-shadow:0_2px_0_#075985,0_4px_14px_rgba(8,47,73,.6)]",
  release: "text-xl font-extrabold",
  trigger: `size-12 rounded-full border border-slate-300 bg-white text-sky-900 shadow-md hover:bg-sky-50 active:scale-95 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-100 dark:hover:bg-slate-700`,
  close:
    "rounded-full bg-white text-sky-900 shadow-lg active:scale-95 dark:bg-slate-800 dark:text-sky-100",
  label: "text-base font-extrabold text-sky-900 dark:text-sky-200",
  group:
    "overflow-hidden rounded-2xl bg-white shadow-[0_4px_0_rgba(3,105,161,.25)] dark:bg-slate-900 dark:shadow-[0_4px_0_rgba(0,0,0,.35)]",
  row: "hover:bg-sky-50 active:bg-sky-100 dark:hover:bg-slate-800 dark:active:bg-slate-700 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-sky-100 dark:[&:not(:last-child)]:border-slate-800",
  icon: "text-sky-600 dark:text-sky-300",
  small: "text-sm font-medium text-slate-600 dark:text-slate-300",
  trackOn: "rounded-full bg-sky-600 dark:bg-sky-500",
  trackOff: "rounded-full bg-slate-300 dark:bg-slate-600",
  knobOn: "rounded-full bg-amber-300 shadow-md",
  knobOff: "rounded-full bg-white shadow-md",
  cover:
    "overflow-hidden rounded-2xl bg-white shadow-[0_4px_0_rgba(3,105,161,.35)] active:translate-y-[3px] active:shadow-none dark:bg-slate-900",
  home: "text-base text-sky-900 dark:text-sky-200",
  focus: focusRingClass,
  ornament: <Clouds />,
};
