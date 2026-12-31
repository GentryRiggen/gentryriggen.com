import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { FLOODGATE_VERSION } from "@/lib/floodgate/version";
import { floodDisplay, floodText } from "./fonts";
import { Screw } from "./ui/kit";

/** The picture is screwed down behind a white line, like a station sign. */
function Fixings() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-[calc(env(safe-area-inset-top)+0.5rem)] bottom-2 rounded-lg border-2 border-[#f8f4e7]/90"
      />
      <Screw className="bottom-4 left-4 !size-3" />
      <Screw className="right-4 bottom-4 !size-3" />
    </>
  );
}

const LETTERS =
  "font-[family-name:var(--font-flood-display),Impact,sans-serif] uppercase tracking-[0.04em]";
const LINE = "border-2 border-[#f8f4e7]/85";

/** One tall enamel sign of the water company: blue glass, white capitals. */
export const FLOODGATE_MENU: GameMenuLook = {
  slug: "floodgate",
  version: FLOODGATE_VERSION,
  fonts: `${floodDisplay.variable} ${floodText.variable}`,
  page: "bg-[linear-gradient(200deg,#2560b8_0%,#164592_22%,#103575_60%,#0b2759_100%)] font-[family-name:var(--font-flood-text),system-ui,sans-serif] text-xl font-semibold text-[#f8f4e7]",
  panel:
    "shadow-[inset_3px_0_0_#f8f4e7,inset_6px_0_0_#12397f,-14px_0_34px_rgba(4,12,28,.55)]",
  backdrop: "bg-[#061226]/60",
  fade: "bg-[linear-gradient(to_top,rgba(11,39,89,.92),rgba(11,39,89,.1)_70%)]",
  title: `pb-2 pl-5 text-6xl text-[#f8f4e7] short:text-5xl ${LETTERS}`,
  release: `text-4xl leading-none text-[#f8f4e7] ${LETTERS}`,
  trigger:
    "size-14 rounded-[10px] border-2 border-[#f8f4e7]/90 bg-[linear-gradient(165deg,#3a78cf,#12397f_60%,#0d2c66)] text-[#f8f4e7] shadow-[0_0_0_3px_#12397f,0_4px_10px_3px_rgba(4,12,28,.45)] active:scale-95 pointer-events-auto",
  close:
    "rounded-[10px] border-2 border-[#12397f] bg-[#f8f4e7] text-[#12397f] active:scale-95",
  label: `text-3xl text-[#ffd36b] ${LETTERS}`,
  group: `rounded-[10px] ${LINE} bg-[#0c2c66]/70`,
  row: "min-h-16 [&:not(:last-child)]:border-b-2 [&:not(:last-child)]:border-[#f8f4e7]/25",
  icon: "text-[#9fd6f5]",
  small: "text-base font-semibold text-[#b9d2ee]",
  trackOn:
    "rounded-[8px] bg-[#e0a63a] shadow-[inset_0_1px_3px_rgba(4,12,28,.5)]",
  trackOff:
    "rounded-[8px] bg-[#081d44] shadow-[inset_0_1px_3px_rgba(4,12,28,.7)]",
  knobOn: "rounded-[5px] bg-[#f8f4e7] shadow",
  knobOff: "rounded-[5px] bg-[#8ea6c9] shadow",
  cover: `overflow-hidden rounded-[10px] ${LINE} bg-[#0c2c66] active:scale-95`,
  home: "text-base text-[#b9d2ee]",
  danger: "text-[#ffb3a3]",
  focus:
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd36b]",
  ornament: <Fixings />,
};
