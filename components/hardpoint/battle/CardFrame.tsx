import type { CardFaction, Side } from "@/lib/hardpoint/battle/types";
import {
  ArsenalMark,
  FactionCrest,
  type PartSize,
  WindowCorners,
} from "../faction/CardParts";
import { FACTION_FOIL, OWNER_RING, factionCard } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface CardFrameProps {
  faction: CardFaction;
  /** Whose card: the outer ring. Null: no ring (the deck builder). */
  owner: Side | null;
  size: PartSize;
  /** The header band's contents (cost, name, pattern). */
  header: React.ReactNode;
  /** Below the art window (a hand card's nameplate). */
  footer?: React.ReactNode;
  children: React.ReactNode;
  /** One of the Arsenal's unique cards: the foil rim and rule (0.20.0). */
  isArsenal?: boolean;
  className?: string;
  testId?: string;
}

/**
 * Any card face's shell in its faction's frame: the frame border, the
 * header band and its rule, then the body. Brass adds an inner hairline
 * (a double frame); the Quiet one cold line down the left edge. Whose
 * card it is shows as a separate outer ring. An Arsenal card swaps the
 * header rule for its faction's foil and runs the same foil round the
 * inside of the frame (the window's sheen and mark are `ArtWindow`'s).
 */
export default function CardFrame({
  faction,
  owner,
  size,
  header,
  footer = null,
  children,
  isArsenal = false,
  className = "",
  testId,
}: CardFrameProps) {
  const look = factionCard(faction);
  const isLarge = size === "large";
  return (
    <div
      data-testid={testId}
      data-card-faction={faction}
      data-owner={owner ?? "none"}
      data-arsenal={isArsenal || undefined}
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 ${look.frame} ${look.body} ${
        owner ? OWNER_RING[owner] : ""
      } ${className}`}
    >
      <div
        className={`relative z-[1] flex shrink-0 items-center justify-between gap-0.5 ${look.header} ${look.name} ${
          isLarge ? "px-1.5 py-1" : "px-[3px] py-[2px]"
        }`}
      >
        {header}
      </div>
      <span
        aria-hidden="true"
        data-testid="hp-card-stripe"
        className={`block shrink-0 ${
          isArsenal
            ? `h-[2px] ${FACTION_FOIL[faction].rim}`
            : `h-[2px] ${look.rule}`
        }`}
      />
      {children}
      {footer}
      {/* A trim from the faction tree (0.17.0) draws an inner line too;
          without one the variable is unset and nothing shows. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] z-20 rounded-[5px] border border-[var(--hp-trim-line,transparent)]"
      />
      {faction === "brass" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2px] z-20 rounded-[5px] border border-[#e8c872]/30"
        />
      )}
      {faction === "quiet" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[22%] bottom-[12%] left-0 z-20 w-px bg-gradient-to-b from-transparent via-[#2dd4bf] to-transparent"
        />
      )}
      {isArsenal && <FoilRim faction={faction} isLarge={isLarge} />}
    </div>
  );
}

interface FoilRimProps {
  faction: CardFaction;
  isLarge: boolean;
}

/**
 * The Arsenal's rim: four thin bars of the faction's foil just inside the
 * frame's border (a gradient border can't follow rounded corners in
 * Safari 15; the card's rounded clip trims the bars' ends instead).
 */
function FoilRim({ faction, isLarge }: FoilRimProps) {
  const rim = `pointer-events-none absolute z-20 ${FACTION_FOIL[faction].rim}`;
  const across = isLarge ? "h-[2px]" : "h-[1.5px]";
  const down = isLarge ? "w-[2px]" : "w-[1.5px]";
  return (
    <>
      <span aria-hidden="true" className={`${rim} inset-x-0 top-0 ${across}`} />
      <span
        aria-hidden="true"
        className={`${rim} inset-x-0 bottom-0 ${across}`}
      />
      <span aria-hidden="true" className={`${rim} inset-y-0 left-0 ${down}`} />
      <span aria-hidden="true" className={`${rim} inset-y-0 right-0 ${down}`} />
    </>
  );
}

interface ArtWindowProps {
  faction: CardFaction;
  size: PartSize;
  /** An Arsenal card: a sheen behind the art and the mark (0.20.0). */
  isArsenal?: boolean;
  children: React.ReactNode;
}

/**
 * The art's window: the faction's backdrop, texture, crest and corners.
 * An Arsenal card adds a faint diagonal sheen behind the art and wears its
 * mark in the top-right corner.
 */
export function ArtWindow({
  faction,
  size,
  isArsenal = false,
  children,
}: ArtWindowProps) {
  const look = factionCard(faction);
  return (
    <div className={`relative min-h-0 flex-1 ${look.window}`}>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${look.texture}`}
      />
      {isArsenal && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${FACTION_FOIL[faction].sheen}`}
        />
      )}
      <FactionCrest
        faction={faction}
        isMono
        className={`pointer-events-none absolute top-1/2 left-1/2 h-[78%] -translate-x-1/2 -translate-y-1/2 ${look.watermark}`}
      />
      <WindowCorners faction={faction} size={size} isLeftOnly={isArsenal} />
      {children}
      {isArsenal && (
        <ArsenalMark
          faction={faction}
          size={size}
          className="pointer-events-none absolute top-[3px] right-[3px] z-10"
        />
      )}
    </div>
  );
}

interface NameplateProps {
  faction: CardFaction;
  name: string;
  /** hand: small type; large: the deck builder's bigger band. */
  size?: "hand" | "large";
}

/** The card's full name on a band in the header's colours. */
export function Nameplate({ faction, name, size = "hand" }: NameplateProps) {
  const look = factionCard(faction);
  return (
    <p
      className={`${DISPLAY} relative z-[1] shrink-0 truncate border-t border-black/40 text-center leading-tight font-bold tracking-tight ${look.header} ${look.name} ${
        size === "large"
          ? "px-1.5 py-0.5 text-sm sm:text-base"
          : "px-1 py-px text-[10px]"
      }`}
    >
      {name}
    </p>
  );
}
