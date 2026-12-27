import type { GameMenuLook } from "@/components/game-kit/menu/types";
import { PLANET_SMASHER_VERSION } from "@/lib/planet-smasher/version";

/** A meteor on its way in. */
function Meteor() {
  return (
    <svg
      viewBox="0 0 160 110"
      aria-hidden="true"
      className="pointer-events-none absolute right-3 bottom-1 h-24"
    >
      <defs>
        <linearGradient id="ps-menu-tail" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ec4899" stopOpacity="0" />
          <stop offset=".6" stopColor="#f97316" stopOpacity=".8" />
          <stop offset="1" stopColor="#fde047" />
        </linearGradient>
      </defs>
      <path d="M154 4 60 98A24 24 0 0 1 28 66z" fill="url(#ps-menu-tail)" />
      <circle cx="46" cy="80" r="19" fill="#6b4a3a" />
      <circle cx="39" cy="74" r="5" fill="#4a3126" />
      <circle cx="53" cy="86" r="4" fill="#4a3126" />
      <circle cx="51" cy="70" r="2.6" fill="#4a3126" />
    </svg>
  );
}

/** Deep space, hot pink and points yellow. Loud on purpose. */
export const PLANET_SMASHER_MENU: GameMenuLook = {
  slug: "planet-smasher",
  version: PLANET_SMASHER_VERSION,
  page: "bg-[#0a0616] bg-[radial-gradient(1.5px_1.5px_at_22%_18%,#fff,transparent),radial-gradient(1px_1px_at_71%_36%,#fff,transparent),radial-gradient(1.5px_1.5px_at_45%_62%,#fbcfe8,transparent),radial-gradient(1px_1px_at_88%_78%,#fff,transparent),radial-gradient(1px_1px_at_12%_84%,#fde047,transparent),radial-gradient(60%_40%_at_100%_100%,rgba(236,72,153,.35),transparent)] text-lg font-bold text-white",
  panel:
    "border-l-4 border-pink-500 shadow-[-10px_0_50px_rgba(236,72,153,.35)]",
  enter: "gm-spring",
  backdrop: "bg-black/60",
  fade: "bg-[linear-gradient(to_top,#0a0616,transparent_70%)]",
  title:
    "-rotate-2 text-[2.1rem] font-black tracking-tight text-yellow-300 uppercase [text-shadow:0_3px_0_#be185d]",
  release: "text-xl leading-tight font-black text-yellow-300",
  trigger:
    "size-14 rounded-full border-2 border-white/30 bg-black/55 text-white active:scale-95",
  close:
    "rounded-full border-2 border-white/40 bg-black/65 text-white active:scale-95",
  label: "text-sm font-black tracking-wide text-pink-300",
  group: "overflow-hidden rounded-3xl border-2 border-white/15 bg-white/[.07]",
  row: "min-h-16 active:bg-pink-500/25 [&:not(:last-child)]:border-b-2 [&:not(:last-child)]:border-white/10",
  icon: "text-pink-400 [stroke-width:2.5]",
  small: "text-sm font-semibold text-white/70",
  trackOn: "rounded-full bg-pink-500 shadow-[0_0_14px_rgba(236,72,153,.7)]",
  trackOff: "rounded-full bg-white/20",
  knobOn: "rounded-full bg-yellow-300",
  knobOff: "rounded-full bg-white/70",
  cover:
    "overflow-hidden rounded-3xl border-2 border-white/25 bg-white/10 active:scale-95",
  home: "text-base text-white/75",
  focus:
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
  ornament: <Meteor />,
};
