import { DECK_RULES, cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { copiesIn, sortedCards } from "@/lib/hardpoint/deck/rules";
import { RANK, rankName } from "@/lib/hardpoint/ranked/ranks";
import CardFace from "../battle/CardFace";
import { useService } from "../service/ServiceContext";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import ScreenHeader from "../menu/ScreenHeader";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface StarterDeckProps {
  faction: FactionId;
  /** You can build decks (from Corporal). */
  canEdit: boolean;
  /** Opens a copy in the deck builder; left out with no empty slot. */
  onCopy?: () => void;
  onBack: () => void;
}

/**
 * A faction's starter deck, read-only (0.15.0): its cards and how many of
 * each. Once you can build decks it can be copied into an empty slot to
 * change (0.61.0). On an iPad (0.22.3) the cards are drawn at the deck
 * builder's size, with their rules on them.
 */
export default function StarterDeck({
  faction,
  canEdit,
  onCopy,
  onBack,
}: StarterDeckProps) {
  const preset = STARTER_BY_FACTION[faction];
  const info = FACTIONS[faction];
  const tone = factionStyle(faction);
  const counts = copiesIn(preset.cards);
  const listed = [...new Set(sortedCards(preset.cards))];
  const { tierOf } = useService();
  return (
    <main
      data-testid="hp-starter"
      data-faction={faction}
      className={`flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-3 sm:max-w-2xl hp-big:my-auto hp-big:max-w-4xl hp-big:gap-5 hp-wide:max-w-6xl">
        <ScreenHeader title={preset.name} onBack={onBack} />
        <div className="flex items-start gap-4 border-b border-white/15 pb-4 hp-big:gap-6 hp-big:pb-6">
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
              data-locked={!canEdit}
              className="mt-2 text-sm leading-snug text-[#a9b4c2] hp-big:mt-3 hp-big:text-lg"
            >
              <p>
                <span className="text-white">The starter stays as it is.</span>{" "}
                {!canEdit
                  ? `You can build your own decks from ${rankName(RANK.corporal)}.`
                  : onCopy
                    ? "Copy it to change its cards."
                    : "To copy it you need an empty deck slot, and yours are all in use."}
              </p>
            </div>
            {canEdit && onCopy && (
              <button
                type="button"
                data-testid="hp-starter-copy"
                onClick={onCopy}
                className={`${GHOST_BUTTON} ${DISPLAY} mt-3 min-h-12 px-5 text-xl hp-big:text-2xl`}
              >
                Copy to edit
              </button>
            )}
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
                  <CardFace
                    unit={id}
                    size="hand"
                    owner={null}
                    serviceTier={tierOf(id)}
                  />
                </span>
                <span className="absolute inset-0 hidden hp-big:block">
                  <CardFace
                    unit={id}
                    size="large"
                    owner={null}
                    serviceTier={tierOf(id)}
                  />
                </span>
              </span>
              <span
                className={`${DISPLAY} text-lg leading-none font-semibold text-[#a9b4c2] hp-big:text-2xl`}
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
