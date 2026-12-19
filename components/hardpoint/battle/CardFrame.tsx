import type { CardFaction, Side } from "@/lib/hardpoint/battle/types";
import { ArsenalTag, type PartSize } from "../faction/CardParts";
import { factionCard } from "../faction/factionStyle";
import ServiceMark from "../service/ServiceMark";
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
  /** Top right, on a hand card: a mech's reach. */
  aside?: React.ReactNode;
  /** Small words under the name. */
  tags?: React.ReactNode;
  /** Along the bottom: the numbers, or what an order does. */
  children?: React.ReactNode;
  /** One of the Arsenal's unique cards: a second line and its mark. */
  isArsenal?: boolean;
  /**
   * Your own card's service tier (0.77.0): its chevrons on the right edge.
   * Never passed for an enemy's card.
   */
  serviceTier?: number;
  className?: string;
  testId?: string;
}

const PAD: Record<PartSize, string> = {
  hand: "p-[5px]",
  board: "p-1.5 [@media(max-height:700px)]:p-[5px] sm:p-2",
  large: "p-2 sm:p-2.5",
};

/** The service mark's size, with its backing. */
const MARK: Record<PartSize, string> = {
  hand: "size-[15px]",
  board: "size-[18px]",
  large: "size-6",
};

const NAME: Record<Exclude<PartSize, "hand">, string> = {
  board:
    "text-[16px] pt-px [@media(max-height:700px)]:text-[15px] sm:text-[21px]",
  large: "text-[21px] pt-0.5 sm:text-[24px]",
};

/**
 * Any card's face (0.28.0, Blacklight): the picture to the edges of a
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
  aside = null,
  tags = null,
  children,
  isArsenal = false,
  serviceTier = 0,
  className = "",
  testId,
}: CardFrameProps) {
  return (
    <div
      data-testid={testId}
      data-card-faction={faction}
      data-owner={owner ?? "none"}
      data-arsenal={isArsenal || undefined}
      className={`relative h-full w-full overflow-hidden rounded-[6px] border bg-[#0b1118] text-left ${factionCard(faction).frame} ${className}`}
    >
      {art}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-black/80 via-black/35 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-black/85 via-black/40 to-transparent"
      />
      <div
        // safe-area-ok: pinned inside the card, not the screen
        className={`absolute inset-x-0 top-0 ${PAD[size]}`}
      >
        <div className="flex min-w-0 flex-col items-start gap-[3px]">
          {size === "hand" ? (
            // Floats, so a long name in a crowded hand drops under them.
            <span
              className={`${DISPLAY} block w-full text-[13.5px] leading-4 font-semibold text-white`}
            >
              <span className="float-left mr-[5px] flex h-4">{corner}</span>
              {aside && <span className="float-right ml-1 flex">{aside}</span>}
              {name}
            </span>
          ) : (
            <span className="flex w-full min-w-0 items-start gap-1.5">
              {corner}
              <span
                className={`${DISPLAY} -mb-1 line-clamp-2 min-w-0 pb-1 leading-[0.95] font-semibold text-white ${NAME[size]}`}
              >
                {name}
              </span>
            </span>
          )}
          {(tags || isArsenal) && (
            <span className="flex flex-wrap gap-[3px]">
              {isArsenal && (
                // A hand card has room for one row of tags: its second line
                // already says Arsenal, so the tag about its reach wins.
                <span
                  className={size === "hand" && tags ? "sr-only" : "contents"}
                >
                  <ArsenalTag faction={faction} size={size} />
                </span>
              )}
              {tags}
            </span>
          )}
        </div>
      </div>
      <div
        // safe-area-ok: pinned inside the card, not the screen
        className={`absolute inset-x-0 bottom-0 ${PAD[size]}`}
      >
        {children}
      </div>
      {serviceTier > 0 && owner !== "enemy" && (
        // On the right edge, between the name and the hull: clear of the
        // cost, the reach and the numbers at any size.
        <span
          data-testid="hp-card-service"
          data-tier={serviceTier}
          className={`pointer-events-none absolute top-1/2 right-[3px] -translate-y-1/2 rounded-[3px] bg-black/65 p-[2px] text-[#eef2f7] ${MARK[size]}`}
        >
          <ServiceMark tier={serviceTier} className="size-full" />
        </span>
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[2px] rounded-[4px] border ${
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
  brass: "border-[var(--hp-trim-line,#f2c14e)]",
  rattlers: "border-[var(--hp-trim-line,#ff4d3d)]",
  quiet: "border-[var(--hp-trim-line,#9b7bff)]",
  overwatch: "border-[var(--hp-trim-line,#3fd8ff)]",
  neutral: "border-[var(--hp-trim-line,#e8eef6)]",
};
