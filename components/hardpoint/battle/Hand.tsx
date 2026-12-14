import { costOf, isOrder } from "@/lib/hardpoint/battle/cards";
import type { Card } from "@/lib/hardpoint/battle/types";
import CardFace from "./CardFace";
import { cardName } from "./cardName";

interface HandProps {
  cards: Card[];
  power: number;
  selectedUid: number | null;
  isPlayerTurn: boolean;
  onTap: (uid: number) => void;
  /** Your paint and trim from the faction tree (0.17.0). */
  className?: string;
}

/** A gentle fan, by distance from the middle card (half steps). */
const FAN: Record<string, string> = {
  "-2.5": "-rotate-[7deg] translate-y-[9px]",
  "-2": "-rotate-[5deg] translate-y-[6px]",
  "-1.5": "-rotate-[4deg] translate-y-[4px]",
  "-1": "-rotate-[2.5deg] translate-y-[2px]",
  "-0.5": "-rotate-[1deg] translate-y-px",
  "0": "",
  "0.5": "rotate-[1deg] translate-y-px",
  "1": "rotate-[2.5deg] translate-y-[2px]",
  "1.5": "rotate-[4deg] translate-y-[4px]",
  "2": "rotate-[5deg] translate-y-[6px]",
  "2.5": "rotate-[7deg] translate-y-[9px]",
};

/** Your hand, fanned. Tap a card to read it and see where it can go. */
export default function Hand({
  cards,
  power,
  selectedUid,
  isPlayerTurn,
  onTap,
  className = "",
}: HandProps) {
  return (
    <div
      data-testid="hp-hand"
      className={`flex h-28 items-end justify-center gap-1.5 px-1 sm:h-32 [@media(max-height:700px)]:h-24 ${className}`}
    >
      {cards.length === 0 && (
        <p className="self-center text-sm text-[#e6edf0]/50">Hand empty</p>
      )}
      {cards.map((card, i) => {
        const offset = String(i - (cards.length - 1) / 2);
        const isSelected = card.uid === selectedUid;
        const cost = costOf(card.unit);
        const canAfford = cost <= power && isPlayerTurn;
        const kind = isOrder(card.unit) ? " order" : "";
        return (
          <button
            key={card.uid}
            type="button"
            data-testid={`hp-hand-${card.unit}`}
            aria-label={`${cardName(card)}${kind}, costs ${cost}${canAfford ? "" : ", not enough power"}`}
            aria-pressed={isSelected}
            onClick={(event) => {
              event.stopPropagation();
              onTap(card.uid);
            }}
            className={`h-full max-w-[88px] min-w-0 flex-1 touch-manipulation rounded-xl transition-transform duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
              isSelected
                ? "z-10 origin-bottom scale-105 shadow-[0_0_0_3px_#7dd3fc,0_12px_24px_rgba(0,0,0,.6)]"
                : `${FAN[offset] ?? ""} shadow-[0_6px_14px_rgba(0,0,0,.5)]`
            } ${canAfford ? "" : "brightness-[.6] saturate-50"}`}
          >
            <CardFace {...card} size="hand" />
          </button>
        );
      })}
    </div>
  );
}
