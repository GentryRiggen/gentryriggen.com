import type { CardFaction } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";
import { FACTION_FOIL, factionStyle } from "./factionStyle";

/**
 * The parts every card face shares (0.28.0, Blacklight): numbers and words
 * laid straight on the art, with no plates, icons or frames round them.
 */

export type PartSize = "hand" | "board" | "large";

const COST_TEXT: Record<PartSize, string> = {
  hand: "text-[21px]",
  board: "text-[22px] [@media(max-height:700px)]:text-[20px] sm:text-[28px]",
  large: "text-[30px] sm:text-[34px]",
};

/** A number better than the card's own right now (0.38.0): state, no pulse. */
const BETTER = "text-[#5dff8f]";

interface CostProps {
  cost: number;
  /** Less than the card's own cost right now. */
  isLowered?: boolean;
  faction: CardFaction;
  size: PartSize;
}

/** The card's cost: a bare number in its faction's neon, top left. */
export function Cost({ cost, isLowered = false, faction, size }: CostProps) {
  return (
    <span
      className={`${DISPLAY} shrink-0 leading-[0.85] font-bold ${isLowered ? BETTER : factionStyle(faction).text} ${COST_TEXT[size]}`}
    >
      {cost}
    </span>
  );
}

const STAT_TEXT: Record<PartSize, string> = {
  hand: "text-[25px]",
  board: "text-[27px] [@media(max-height:700px)]:text-[23px] sm:text-[36px]",
  large: "text-[36px] sm:text-[42px]",
};

interface StatProps {
  kind: "atk" | "hull";
  value: number;
  /** The hull's full value: shown small after it once it is damaged. */
  max?: number;
  /** An attack above the card's own right now. */
  isRaised?: boolean;
  faction: CardFaction;
  size: PartSize;
}

/**
 * Attack in white, or hull in the faction's neon. A damaged hull turns red
 * and says what it was out of.
 */
export function Stat({
  kind,
  value,
  max,
  isRaised = false,
  faction,
  size,
}: StatProps) {
  const isDamaged = kind === "hull" && max !== undefined && value < max;
  return (
    <span
      className={`${DISPLAY} shrink-0 leading-[0.8] font-bold ${STAT_TEXT[size]} ${
        kind === "atk"
          ? isRaised
            ? BETTER
            : "text-white"
          : isDamaged
            ? "text-[#ff5a4e]"
            : factionStyle(faction).text
      }`}
    >
      {value}
      {isDamaged && (
        <span className="text-[0.55em] font-semibold text-[#eef2f7]/70">
          /{max}
        </span>
      )}
    </span>
  );
}

const TAG_TEXT: Record<PartSize, string> = {
  hand: "text-[10px]",
  board: "text-[11px] sm:text-[13px]",
  large: "text-[13px] sm:text-[14px]",
};

interface TagProps {
  size: PartSize;
  children: React.ReactNode;
  testId?: string;
  /** Fill and lettering, for a tag that isn't the plain quiet one. */
  tone?: string;
  isHiddenFromReaders?: boolean;
}

/** A word or two about the card, small and flat under its name. */
export function Tag({
  size,
  children,
  testId,
  tone = "bg-[#0a1017]/70 backdrop-blur-sm text-[#eef2f7]",
  isHiddenFromReaders = false,
}: TagProps) {
  return (
    <span
      data-testid={testId}
      aria-hidden={isHiddenFromReaders || undefined}
      className={`${DISPLAY} inline-flex items-center gap-0.5 rounded-[4px] px-[3px] leading-[1.25] font-semibold whitespace-nowrap ${tone} ${TAG_TEXT[size]}`}
    >
      {children}
    </span>
  );
}

interface ArsenalTagProps {
  faction: CardFaction;
  size: PartSize;
}

/** A special card's mark: the one tag filled with the faction's neon. */
export function ArsenalTag({ faction, size }: ArsenalTagProps) {
  const foil = FACTION_FOIL[faction];
  return (
    <Tag
      size={size}
      testId="hp-arsenal-mark"
      tone={`${foil.ribbon} ${foil.ribbonText}`}
    >
      Special
    </Tag>
  );
}
