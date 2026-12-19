import { isOrder } from "@/lib/hardpoint/battle/cards";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { orderArt, unitArt } from "../art/art";
import Picture from "../art/Picture";
import FactionEmblem from "../faction/FactionEmblem";

interface DeckCoverProps {
  /** The cover card (`coverOf`), or null for an empty deck. */
  card: CardId | null;
  /** The deck's faction: a neutral card wears its picture. */
  faction: FactionId;
  /** Size and placement; the picture covers it. */
  className?: string;
}

/**
 * A deck's picture (0.82.0): its cover card's painted art, as the hand
 * shows it but unpainted, a neutral card in the deck's faction's light. An
 * empty deck shows its faction's emblem on black. Decorative: the name
 * beside it says which deck it is.
 */
export default function DeckCover({
  card,
  faction,
  className = "",
}: DeckCoverProps) {
  if (!card) {
    return (
      <span
        aria-hidden="true"
        data-cover="none"
        className={`flex items-center justify-center bg-[#0b1118] ${className}`}
      >
        <FactionEmblem faction={faction} className="size-1/2 opacity-40" />
      </span>
    );
  }
  const isPlay = isOrder(card);
  return (
    <span aria-hidden="true" data-cover={card} className={`block ${className}`}>
      <Picture
        src={
          isPlay ? orderArt(card, faction) : unitArt(card, { side: faction })
        }
        width={480}
        height={isPlay ? 480 : 600}
        className="h-full w-full object-cover object-[50%_28%]"
      />
    </span>
  );
}
