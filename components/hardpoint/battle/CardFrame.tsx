import type { CardFaction, Side } from "@/lib/hardpoint/battle/types";
import { ArsenalTag, type PartSize } from "../faction/CardParts";
import { factionCard } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface CardFrameProps {
  faction: CardFaction;
  /** Whose card, for tests and styles; null: no one's (the deck builder). */
  owner: Side | null;
  size: PartSize;
  /** The picture, filling the card. */
  art: React.ReactNode;
  /** Top left: the cost, or the clock of a mech still waking. */
  corner: React.ReactNode;
  name: string;
  /** Small words under the name. */
  tags?: React.ReactNode;
  /** Along the bottom: the numbers, or what an order does. */
  children?: React.ReactNode;
  /** One of the Arsenal's unique cards: a second line and its mark. */
  isArsenal?: boolean;
  className?: string;
  testId?: string;
}

const PAD: Record<PartSize, string> = {
  hand: "p-[5px]",
  board: "p-1.5 sm:p-2",
  large: "p-2 sm:p-2.5",
};

const NAME: Record<PartSize, string> = {
  hand: "text-[14px] pt-px",
  board: "text-[16px] pt-px sm:text-[21px]",
  large: "text-[21px] pt-0.5 sm:text-[24px]",
};

/**
 * Any card's face (0.26.0, Blacklight): the picture to the edges of a
 * black card, one thin line of neon round it, and the words and numbers
 * on the picture with a short fade to black behind them. The line is the
 * faction's, or a trim's from its tree (`--hp-trim`, and `--hp-trim-line`
 * just inside it). Nothing about it moves or pulses.
 */
export default function CardFrame({
  faction,
  owner,
  size,
  art,
  corner,
  name,
  tags = null,
  children,
  isArsenal = false,
  className = "",
  testId,
}: CardFrameProps) {
  return (
    <div
      data-testid={testId}
      data-card-faction={faction}
      data-owner={owner ?? "none"}
      data-arsenal={isArsenal || undefined}
      className={`relative h-full w-full overflow-hidden rounded-[4px] border bg-black text-left ${factionCard(faction).frame} ${className}`}
    >
      {art}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-black/85 via-black/50 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-black/90 via-black/55 to-transparent"
      />
      <div
        className={`absolute inset-0 flex flex-col justify-between ${PAD[size]}`}
      >
        <div className="flex min-w-0 flex-col items-start gap-[3px]">
          <span className="flex w-full min-w-0 items-start gap-[5px]">
            {corner}
            <span
              className={`${DISPLAY} line-clamp-2 min-w-0 leading-[0.95] font-semibold text-white ${NAME[size]}`}
            >
              {name}
            </span>
          </span>
          {(tags || isArsenal) && (
            <span className="flex flex-wrap gap-[3px]">
              {isArsenal && <ArsenalTag faction={faction} size={size} />}
              {tags}
            </span>
          )}
        </div>
        {children}
      </div>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[2px] rounded-[2px] border ${
          isArsenal
            ? `opacity-70 ${ARSENAL_LINE[faction]}`
            : "border-[var(--hp-trim-line,transparent)]"
        }`}
      />
    </div>
  );
}

/** The Arsenal's second line, inside the frame. */
const ARSENAL_LINE: Record<CardFaction, string> = {
  brass: "border-[var(--hp-trim-line,#ffd400)]",
  rattlers: "border-[var(--hp-trim-line,#ff4a0a)]",
  quiet: "border-[var(--hp-trim-line,#1dffb0)]",
  overwatch: "border-[var(--hp-trim-line,#2f7bff)]",
  neutral: "border-[var(--hp-trim-line,#dfe6f2)]",
};
