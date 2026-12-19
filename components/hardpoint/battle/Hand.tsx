import { isOrder } from "@/lib/hardpoint/battle/cards";
import { type TurnSoFar, playCost } from "@/lib/hardpoint/battle/combo";
import type { Card } from "@/lib/hardpoint/battle/types";
import { useService } from "../service/ServiceContext";
import type { HardpointLayout } from "../useHardpointLayout";
import CardFace from "./CardFace";
import { cardName } from "./cardName";

interface HandProps {
  cards: Card[];
  power: number;
  /** What your turn has done so far: it can change what a card costs. */
  turn: TurnSoFar;
  /** The cards you can play right now: affordable, with somewhere to go. */
  playable: ReadonlySet<number>;
  selectedUid: number | null;
  isPlayerTurn: boolean;
  onTap: (uid: number) => void;
  /** A press on a card that may be played: it may become a drag. */
  onPress?: (uid: number, event: React.PointerEvent) => void;
  /** The card being dragged: its place in the hand stays, empty. */
  draggedUid?: number | null;
  /** Your paint and trim from the faction tree (0.17.0). */
  className?: string;
  /**
   * phone: a row of small cards under the board; tall: the same row with
   * full-size cards; wide: a flat grid of full-size cards beside the board
   * (0.21.1).
   */
  layout?: HardpointLayout;
}

/** The hand's shape and its card buttons' size, by layout. */
const PHONE = {
  hand: "flex h-[7.5rem] items-end justify-center gap-1.5 pt-2 sm:h-36 [@media(max-height:700px)]:h-[6.5rem]",
  card: "h-full max-w-[96px] min-w-0 flex-1",
};
const SHAPE: Record<HardpointLayout, { hand: string; card: string }> = {
  phone: PHONE,
  side: PHONE,
  // Sized by the screen's height, so the board keeps its share.
  tall: {
    hand: "flex h-[14vh] items-end justify-center gap-3 px-2",
    card: "h-full max-w-[10.5vh] min-w-0 flex-1",
  },
  wide: {
    hand: "grid grid-cols-3 content-center gap-3",
    card: "aspect-[3/4] w-full min-w-0",
  },
};

/**
 * Your hand, in a row. Tap a card to read it and see where it can go. A card
 * you can play wears the same white frame as a mech that can act; the rest
 * are dim.
 */
export default function Hand({
  cards,
  power,
  turn,
  playable,
  selectedUid,
  isPlayerTurn,
  onTap,
  onPress,
  draggedUid = null,
  className = "",
  layout = "phone",
}: HandProps) {
  const shape = SHAPE[layout];
  const isRow = layout !== "wide";
  const { tierOf } = useService();
  return (
    <div
      data-testid="hp-hand"
      data-layout={layout}
      className={`${shape.hand} ${className}`}
    >
      {cards.length === 0 && (
        <p
          className={`self-center text-sm text-[#a9b4c2] ${isRow ? "" : "col-span-3 text-center"}`}
        >
          Hand empty
        </p>
      )}
      {cards.map((card) => {
        const isSelected = card.uid === selectedUid;
        const cost = playCost(turn, card.unit);
        const canAfford = cost <= power && isPlayerTurn;
        const canPlay = isPlayerTurn && playable.has(card.uid);
        const kind = isOrder(card.unit) ? " order" : "";
        return (
          <button
            key={card.uid}
            type="button"
            data-testid={`hp-hand-${card.unit}`}
            aria-label={`${cardName(card)}${kind}, costs ${cost}${canPlay ? "" : canAfford ? ", nowhere to play it" : ", not enough power"}`}
            aria-pressed={isSelected}
            onPointerDown={
              canPlay && onPress
                ? (event) => onPress(card.uid, event)
                : undefined
            }
            onClick={(event) => {
              event.stopPropagation();
              onTap(card.uid);
            }}
            className={`${shape.card} ${canPlay ? "touch-none select-none" : "touch-manipulation"} rounded-[6px] transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isSelected
                ? "hp-picked z-10 -translate-y-2"
                : canPlay && card.uid !== draggedUid
                  ? "hp-ready"
                  : ""
            } ${
              card.uid === draggedUid
                ? "opacity-25"
                : canPlay || isSelected
                  ? ""
                  : "brightness-50 saturate-[.4]"
            }`}
          >
            <CardFace
              {...card}
              cost={cost}
              serviceTier={tierOf(card.unit)}
              size={layout === "phone" || layout === "side" ? "hand" : "large"}
            />
          </button>
        );
      })}
    </div>
  );
}
