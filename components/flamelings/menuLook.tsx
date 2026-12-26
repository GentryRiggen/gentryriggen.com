import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { FLAMELINGS_VERSION } from "@/lib/flamelings/version";
import { flDisplay } from "./fonts";
import {
  CHROME_BG,
  DISPLAY,
  FOCUS_RING,
  STICKER,
  STICKER_BUTTON,
} from "./styles";

/** Sparks drifting up off the picture. */
function Sparks() {
  return (
    <svg
      viewBox="0 0 400 120"
      aria-hidden="true"
      className="pointer-events-none absolute right-0 bottom-0 h-28 w-full"
    >
      <g fill="#ffc53d">
        <circle className="fl-twinkle" cx="318" cy="84" r="5" />
        <circle
          className="fl-twinkle [animation-delay:.6s]"
          cx="352"
          cy="52"
          r="3.5"
        />
        <circle
          className="fl-twinkle [animation-delay:1.2s]"
          cx="286"
          cy="58"
          r="2.6"
        />
      </g>
      <g fill="#ff8a3d">
        <circle
          className="fl-twinkle [animation-delay:.9s]"
          cx="368"
          cy="92"
          r="3"
        />
        <circle
          className="fl-twinkle [animation-delay:1.6s]"
          cx="334"
          cy="26"
          r="2.6"
        />
      </g>
    </svg>
  );
}

/** The shelf at dusk: cream stickers on peach and lavender. */
export const FLAMELINGS_MENU: GameMenuLook = {
  slug: "flamelings",
  version: FLAMELINGS_VERSION,
  fonts: flDisplay.variable,
  page: `${CHROME_BG} ${DISPLAY} text-xl font-medium`,
  panel: "shadow-[-14px_0_40px_rgba(30,10,40,.4)] sm:rounded-l-[36px]",
  enter: "gm-spring",
  backdrop: "bg-[#1b1430]/55",
  fade: "bg-[linear-gradient(to_top,#ffe3c4,rgba(255,227,196,.55)_18%,transparent_42%)] dark:bg-[linear-gradient(to_top,#2a1d47,rgba(42,29,71,.55)_24%,transparent_55%)]",
  title:
    "text-4xl font-bold tracking-tight text-[#7a3d2c] [text-shadow:0_0_3px_#ffe3c4,0_0_10px_#ffe3c4] dark:text-[#ffe6c4] dark:[text-shadow:0_2px_6px_#2a1d47]",
  release: "text-2xl leading-tight font-semibold text-[#c2410c]",
  trigger: `${STICKER_BUTTON} size-16`,
  close: `${STICKER_BUTTON} size-16!`,
  label: "text-lg font-semibold text-[#7a3d2c] dark:text-[#ffe6c4]",
  group: `overflow-hidden ${STICKER}`,
  row: "min-h-16 px-5 active:bg-[#ffe9cc] [&:not(:last-child)]:border-b-2 [&:not(:last-child)]:border-[#ffe9cc]",
  icon: "text-[#f2542d]",
  small: "text-base font-medium text-[#7a5a78]",
  trackOn:
    "rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#f2542d] shadow-[inset_0_2px_3px_rgba(120,40,10,.35)]",
  trackOff:
    "rounded-full bg-[#e7c9a3] shadow-[inset_0_2px_3px_rgba(58,35,64,.2)]",
  knobOn: "rounded-full bg-[#fff6e6] shadow-[0_2px_4px_rgba(58,35,64,.4)]",
  knobOff: "rounded-full bg-[#fff6e6] shadow-[0_2px_4px_rgba(58,35,64,.3)]",
  cover: `overflow-hidden ${STICKER} transition-transform active:translate-y-[3px]`,
  home: "text-lg text-[#7a5a78] dark:text-[#c9a9d6]",
  focus: FOCUS_RING,
  ornament: <Sparks />,
};
