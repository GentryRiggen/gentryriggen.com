import { COLOURS, type ColourId } from "@/lib/hardpoint/tree/catalog";
import FactionEmblem from "../faction/FactionEmblem";
import { DISPLAY } from "../styles";

interface VictoryBannerProps {
  /** A banner Colour (a paint or trim id draws nothing). */
  id: ColourId;
  /** Hanging still, small: the tree screen's preview. */
  isPreview?: boolean;
  className?: string;
}

/** Each banner's cloth, its fringe and its line, in its leader's voice. */
const BANNERS: Readonly<
  Partial<
    Record<
      ColourId,
      {
        cloth: string;
        edge: string;
        text: string;
        /** Behind the words, where the cloth is busy. */
        plate?: string;
        motto: string;
        by: string;
      }
    >
  >
> = {
  "brass-banner": {
    cloth:
      "bg-gradient-to-b from-[#7a2230] via-[#5a1621] to-[#3d0e16] [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]",
    edge: "bg-[repeating-linear-gradient(90deg,#e8c872_0_3px,#8a6a24_3px_6px)]",
    text: "text-[#f3e2ad]",
    motto: "As was always expected.",
    by: "Marshal Vane",
  },
  "rattlers-banner": {
    cloth:
      "bg-[conic-gradient(#f5f5f4_25%,#111_0_50%,#f5f5f4_0_75%,#111_0)] bg-[size:20px_20px] [clip-path:polygon(0_0,100%_0,100%_86%,0_100%)]",
    edge: "bg-[repeating-linear-gradient(135deg,#ea580c_0_6px,#120c09_6px_12px)]",
    text: "text-[#fdba74]",
    plate: "rounded-lg bg-[#120c09]/90 px-2.5 py-1 ring-1 ring-[#ea580c]/70",
    motto: "LOUDER! AGAIN!",
    by: "Boss Rattle",
  },
  "quiet-banner": {
    cloth:
      "bg-gradient-to-b from-[#26343a] to-[#0d1417] [clip-path:polygon(0_0,100%_0,100%_72%,50%_100%,0_72%)]",
    edge: "bg-[#2dd4bf]/70",
    text: "text-[#d5ebe7]",
    motto: "Sorry. It's over.",
    by: "Wren",
  },
  "overwatch-banner": {
    cloth:
      "bg-gradient-to-b from-[#e6eef7] to-[#b9c6d4] [clip-path:polygon(0_0,100%_0,100%_100%,0_100%)]",
    edge: "bg-[linear-gradient(90deg,#f59e0b_0_22%,#2f6fea_22%)]",
    text: "text-[#0b1220]",
    motto: "Predicted. Logged. Filed.",
    by: "Director Pell",
  },
};

/**
 * A victory flourish from the faction tree (0.17.0): your faction's
 * banner drops over the field when you win, with one line from your
 * leader. Decoration only: it never takes a tap.
 */
export default function VictoryBanner({
  id,
  isPreview = false,
  className = "",
}: VictoryBannerProps) {
  const look = BANNERS[id];
  if (!look) return null;
  const faction = COLOURS[id].faction;
  return (
    <div
      aria-hidden={isPreview}
      data-testid="hp-victory-banner"
      data-banner={id}
      className={`pointer-events-none flex flex-col items-center ${isPreview ? "" : "hp-unfurl"} ${className}`}
    >
      <span
        aria-hidden="true"
        className="block h-1.5 w-[112%] rounded-full bg-gradient-to-b from-[#9ca3af] to-[#374151] shadow-[0_2px_4px_rgba(0,0,0,.6)]"
      />
      <div
        className={`relative w-full ${isPreview ? "" : "hp-sway"} drop-shadow-[0_10px_18px_rgba(0,0,0,.6)]`}
      >
        <span aria-hidden="true" className={`block h-1.5 ${look.edge}`} />
        <div
          className={`flex flex-col items-center gap-1 px-3 pt-2 ${isPreview ? "pb-5" : "pb-8"} ${look.cloth}`}
        >
          <FactionEmblem
            faction={faction}
            className={isPreview ? "size-6" : "size-10"}
          />
          {!isPreview && (
            <span
              className={`flex flex-col items-center gap-0.5 ${look.plate ?? ""}`}
            >
              <p
                className={`${DISPLAY} text-center text-lg leading-tight font-black tracking-wide ${look.text}`}
              >
                {look.motto}
              </p>
              <p
                className={`${DISPLAY} text-[11px] font-bold tracking-[0.2em] uppercase opacity-75 ${look.text}`}
              >
                {look.by}
              </p>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
