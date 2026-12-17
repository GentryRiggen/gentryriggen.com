import { ARSENAL, cardDef } from "@/lib/hardpoint/battle/cards";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  type ArsenalId,
  arsenalCost,
  isArsenalId,
} from "@/lib/hardpoint/tree/catalog";
import type { Trees } from "@/lib/hardpoint/tree/tree";
import CardFace from "../battle/CardFace";
import { FOCUS, HEADING, MUTED } from "../menu/look";
import { DISPLAY, GHOST_BUTTON } from "../styles";
import ScrapIcon from "./ScrapIcon";

interface SpecialCardsProps {
  faction: FactionId;
  scrap: number;
  trees: Trees;
  onBuy: (id: ArsenalId) => void;
  /** Opens your decks; left out until they open. */
  onDecks?: () => void;
}

/**
 * The faction's two special cards: each one's face, its rule and where you
 * stand with it. A price to tap once you have the Scrap, how much of it you
 * have until then, and the way to your decks once it is yours.
 */
export default function SpecialCards({
  faction,
  scrap,
  trees,
  onBuy,
  onDecks,
}: SpecialCardsProps) {
  return (
    <ul data-testid="hp-specials" className="grid grid-cols-2 gap-4 md:gap-8">
      {ARSENAL[faction].filter(isArsenalId).map((id) => {
        const def = cardDef(id);
        const cost = arsenalCost(id);
        const isOwned = trees[faction].owned.includes(id);
        const state = isOwned
          ? "owned"
          : scrap >= cost
            ? "affordable"
            : "short";
        return (
          <li
            key={id}
            data-testid={`hp-special-${id}`}
            data-state={state}
            className="flex flex-col gap-3 md:flex-row md:gap-5"
          >
            <span className="relative block aspect-[3/4] w-full shrink-0 md:w-44">
              <CardFace unit={id} size="large" owner={null} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-3">
              <span className="flex flex-col gap-1">
                <span className={`${HEADING} text-2xl md:text-3xl`}>
                  {def.name}
                </span>
                <span className="text-sm leading-snug text-[#c3cad4] md:text-base">
                  {def.rule}
                </span>
              </span>
              <span className="mt-auto flex flex-col gap-2">
                {state === "owned" && (
                  <>
                    <span className="text-sm text-[var(--hp-neon,#e4ff1a)]">
                      ✓ Yours
                    </span>
                    {onDecks ? (
                      <button
                        type="button"
                        data-testid={`hp-special-decks-${id}`}
                        onClick={onDecks}
                        className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
                      >
                        To your decks
                      </button>
                    ) : (
                      <span className={`text-xs leading-snug ${MUTED}`}>
                        You can build decks from Corporal.
                      </span>
                    )}
                  </>
                )}
                {state === "affordable" && (
                  <button
                    type="button"
                    data-testid={`hp-buy-${id}`}
                    aria-label={`Buy ${def.name} for ${cost} Scrap`}
                    onClick={() => onBuy(id)}
                    className={`${DISPLAY} ${FOCUS} min-h-12 touch-manipulation rounded-[2px] border border-[var(--hp-neon,#e4ff1a)] px-2 text-xl leading-none font-semibold whitespace-nowrap text-[#eef2f7] tabular-nums transition-colors active:bg-[#12151b]`}
                  >
                    Buy · {cost} Scrap
                  </button>
                )}
                {state === "short" && (
                  <ScrapProgress id={id} scrap={scrap} cost={cost} />
                )}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

interface ScrapProgressProps {
  id: ArsenalId;
  scrap: number;
  cost: number;
}

/** "42 of 60 Scrap" over a thin bar. */
function ScrapProgress({ id, scrap, cost }: ScrapProgressProps) {
  return (
    <span className="flex min-h-12 flex-col justify-center gap-2">
      <span
        data-testid={`hp-progress-${id}`}
        className={`${DISPLAY} flex items-center gap-1.5 text-xl leading-none font-semibold whitespace-nowrap tabular-nums`}
      >
        <ScrapIcon className="size-4" />
        {scrap} of {cost} Scrap
      </span>
      <svg
        viewBox="0 0 100 3"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="h-[3px] w-full"
      >
        <rect width={100} height={3} className="fill-[#262b33]" />
        <rect
          width={(100 * scrap) / cost}
          height={3}
          className="fill-[var(--hp-neon,#e4ff1a)]"
        />
      </svg>
    </span>
  );
}
