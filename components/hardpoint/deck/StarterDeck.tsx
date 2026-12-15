import { DECK_RULES, cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { copiesIn, sortedCards } from "@/lib/hardpoint/deck/rules";
import { WORKSHOP_COST } from "@/lib/hardpoint/tree/catalog";
import CardFace from "../battle/CardFace";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import ScreenHeader from "../menu/ScreenHeader";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import LockIcon from "./LockIcon";

interface StarterDeckProps {
  faction: FactionId;
  /** This faction's decks can be built and edited already. */
  hasWorkshop: boolean;
  onBack: () => void;
}

/**
 * A faction's starter deck, read-only (0.15.0): its cards and how many of
 * each, under a lock that says how to get the Workshop (bought with
 * Scrap in the faction's tree since 0.17.0). On an iPad (0.22.3) the cards
 * are drawn at the deck builder's size, with their rules on them.
 */
export default function StarterDeck({
  faction,
  hasWorkshop,
  onBack,
}: StarterDeckProps) {
  const preset = STARTER_BY_FACTION[faction];
  const info = FACTIONS[faction];
  const tone = factionStyle(faction);
  const counts = copiesIn(preset.cards);
  const listed = [...new Set(sortedCards(preset.cards))];
  return (
    <main
      data-testid="hp-starter"
      data-faction={faction}
      className={`flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-3 sm:max-w-2xl hp-big:my-auto hp-big:max-w-4xl hp-big:gap-5 hp-wide:max-w-6xl">
        <ScreenHeader title={preset.name} onBack={onBack} />
        <div className="flex items-start gap-4 border-b border-[#262b33] pb-4 hp-big:gap-6 hp-big:pb-6">
          <FactionEmblem
            faction={faction}
            weight={0.8}
            className="size-12 hp-big:size-20"
          />
          <div className="min-w-0 flex-1">
            <p
              className={`${DISPLAY} flex items-baseline justify-between gap-2 text-2xl leading-none font-bold text-white hp-big:text-4xl`}
            >
              {info.name} starter
              <span
                className={`shrink-0 text-[0.8em] font-semibold ${tone.text}`}
              >
                {preset.cards.length}/{DECK_RULES.size} cards
              </span>
            </p>
            <div
              data-testid="hp-starter-lock"
              data-locked={!hasWorkshop}
              className="mt-2 flex items-start gap-2 text-sm leading-snug text-[#98a2b0] hp-big:mt-3 hp-big:gap-3 hp-big:text-lg"
            >
              <LockIcon className="mt-0.5 size-3.5 hp-big:mt-1 hp-big:size-5" />
              {hasWorkshop ? (
                <p>
                  <span className="text-white">
                    The starter stays as it is.
                  </span>{" "}
                  Build your own {info.short} decks under Your decks.
                </p>
              ) : (
                <p>
                  <span className="text-white">Buy the Workshop.</span> This
                  deck is locked. The {info.short} Workshop costs{" "}
                  {WORKSHOP_COST} Scrap in its faction tree, and opens your own{" "}
                  {info.short} decks. Ranked battles pay Scrap.
                </p>
              )}
            </div>
          </div>
        </div>
        <ul
          data-testid="hp-starter-cards"
          className="grid grid-cols-4 gap-2 sm:grid-cols-5 hp-big:grid-cols-4 hp-big:gap-4 hp-wide:grid-cols-5"
        >
          {listed.map((id) => (
            <li
              key={id}
              data-testid={`hp-starter-card-${id}`}
              className="flex flex-col items-center gap-1 hp-big:gap-2"
            >
              <span className="relative block aspect-[3/4] w-full">
                <span className="contents hp-big:hidden">
                  <CardFace unit={id} size="hand" owner={null} />
                </span>
                <span className="absolute inset-0 hidden hp-big:block">
                  <CardFace unit={id} size="large" owner={null} />
                </span>
              </span>
              <span
                className={`${DISPLAY} text-lg leading-none font-semibold text-[#98a2b0] hp-big:text-2xl`}
                aria-label={`${cardDef(id).name}, ${counts.get(id) ?? 0} in deck`}
              >
                ×{counts.get(id) ?? 0}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
