import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { TIDES_OUT_VERSION } from "@/lib/tides-out/version";
import { tideDisplay, tideText } from "./fonts";

/** Three stripes down the edge, as on the buggy's nose. */
function Stripes() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-6 flex h-full -skew-x-12 gap-1 opacity-90"
    >
      <i className="block h-full w-2.5 bg-[#f2571a]" />
      <i className="block h-full w-2.5 bg-[#ffb52e]" />
      <i className="block h-full w-2.5 bg-[#12a5a0]" />
    </span>
  );
}

/** A 1970s surf and buggy-race poster: cream, sun orange, sea teal. */
export const TIDES_OUT_MENU: GameMenuLook = {
  slug: "tides-out",
  version: TIDES_OUT_VERSION,
  fonts: `${tideDisplay.variable} ${tideText.variable}`,
  page: "bg-[#fff3dc] font-[family-name:var(--font-tide-text),system-ui,sans-serif] text-lg font-medium text-[#12343b]",
  panel: "border-l-[6px] border-[#f2571a]",
  backdrop: "bg-[#06262c]/60",
  fade: "bg-[linear-gradient(to_top,rgba(6,38,44,.8),transparent_70%)]",
  title:
    "pl-16 font-[family-name:var(--font-tide-display)] text-5xl text-[#fff3dc]",
  release:
    "font-[family-name:var(--font-tide-display)] text-3xl leading-tight text-[#d8430c]",
  trigger:
    "size-14 rounded-full border-2 border-[#fff3dc]/40 bg-[#0c2b34]/85 text-[#fff3dc] shadow-[0_3px_14px_rgba(6,20,26,.35)] active:scale-95 pointer-events-auto",
  close:
    "rounded-full border-4 border-[#12343b] bg-[#fff3dc] text-[#12343b] active:scale-95",
  label: "font-[family-name:var(--font-tide-display)] text-2xl text-[#0b7f7b]",
  group: "border-y-4 border-[#12343b] bg-[#fffaf0]",
  row: "min-h-14 font-semibold [&:not(:last-child)]:border-b-2 [&:not(:last-child)]:border-[#12343b]/15",
  icon: "text-[#d8430c]",
  small: "text-base font-medium text-[#4a6469]",
  trackOn: "rounded-full bg-[#0b8f8a]",
  trackOff: "rounded-full bg-[#c9bda3]",
  knobOn: "rounded-full bg-[#fffaf0]",
  knobOff: "rounded-full bg-[#fffaf0]",
  cover:
    "overflow-hidden border-4 border-[#12343b] bg-[#fffaf0] active:scale-95",
  home: "text-base font-semibold text-[#4a6469]",
  danger: "text-[#b3261e]",
  focus:
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1a7fd0]",
  ornament: <Stripes />,
};
