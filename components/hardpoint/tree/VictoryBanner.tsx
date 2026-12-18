import { COLOURS, type ColourId } from "@/lib/hardpoint/tree/catalog";
import FactionEmblem from "../faction/FactionEmblem";
import { NEON_VAR } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface VictoryBannerProps {
  /** A banner Colour (a paint or trim id draws nothing). */
  id: ColourId;
  /** Hanging still, small: the tree screen's preview. */
  isPreview?: boolean;
  className?: string;
}

/**
 * Each banner's cut (a 100 by 100 box stretched over it), a second line
 * inside it, and its words in its leader's voice.
 */
const BANNERS: Readonly<
  Partial<
    Record<ColourId, { cut: string; detail: string; motto: string; by: string }>
  >
> = {
  // A swallowtail.
  "brass-banner": {
    cut: "M0 0 H100 V100 L50 82 L0 100 Z",
    detail: "M6 0 V91 M94 0 V91",
    motto: "As was always expected.",
    by: "Marshal Vane",
  },
  // A flag with a checkered foot.
  "rattlers-banner": {
    cut: "M0 0 H100 V100 H0 Z",
    detail:
      "M0 86 H100 M0 93 H100 M12.5 86 V93 M25 86 V100 M37.5 86 V93 M50 86 V100 M62.5 86 V93 M75 86 V100 M87.5 86 V93",
    motto: "LOUDER! AGAIN!",
    by: "Boss Rattle",
  },
  // A pennant.
  "quiet-banner": {
    cut: "M0 0 H100 V72 L50 100 L0 72 Z",
    detail: "M50 84 V100",
    motto: "Sorry. It's over.",
    by: "Wren",
  },
  // A stamped form.
  "overwatch-banner": {
    cut: "M0 0 H100 V100 H0 Z",
    detail: "M0 88 H100 M22 88 V100",
    motto: "Predicted. Logged. Filed.",
    by: "Director Pell",
  },
};

/**
 * A victory flourish from the faction tree (0.17.0): your faction's
 * banner drops over the field when you win, with one line from your
 * leader: black cloth with a neon edge (0.26.0). Decoration only: it
 * never takes a tap.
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
      className={`${NEON_VAR[faction]} pointer-events-none flex flex-col items-center ${isPreview ? "" : "hp-unfurl"} ${className}`}
    >
      <span aria-hidden="true" className="block h-px w-[116%] bg-white" />
      <div
        className={`relative flex w-full flex-col items-center gap-2 ${
          isPreview ? "px-2 pt-3 pb-9" : "px-4 pt-5 pb-12"
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full overflow-visible fill-black stroke-[var(--hp-neon)]"
        >
          <path
            d={look.cut}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={look.detail}
            strokeWidth={1}
            opacity={0.55}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <FactionEmblem
          faction={faction}
          className={`relative ${isPreview ? "size-7" : "size-10"}`}
        />
        {!isPreview && (
          <span className="relative flex flex-col items-center gap-1 text-center">
            <p
              className={`${DISPLAY} text-2xl leading-none font-bold text-white`}
            >
              {look.motto}
            </p>
            <p className="text-xs text-[#a9b4c2]">{look.by}</p>
          </span>
        )}
      </div>
    </div>
  );
}
