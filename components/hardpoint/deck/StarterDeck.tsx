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
 * Scrap in the faction's tree since 0.17.0).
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
      <div className="flex h-fit w-full max-w-md flex-col gap-3 sm:max-w-2xl">
        <ScreenHeader title={preset.name} onBack={onBack} />
        <div
          className={`overflow-hidden rounded-2xl border-2 bg-[#0b0f14]/85 ${tone.border}`}
        >
          <p
            className={`${DISPLAY} flex items-center gap-2 px-3 py-1.5 text-sm font-bold tracking-wide uppercase ${tone.header} ${tone.text}`}
          >
            <FactionEmblem faction={faction} className="size-4" />
            {info.name} starter
            <span className="ml-auto text-xs normal-case opacity-80">
              {preset.cards.length}/{DECK_RULES.size} cards
            </span>
          </p>
          <div
            data-testid="hp-starter-lock"
            data-locked={!hasWorkshop}
            className="flex items-start gap-3 px-3 py-2.5"
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-xl border-2 bg-[#1a232d] ${tone.border} ${tone.text}`}
            >
              <LockIcon className="size-5" />
            </span>
            {hasWorkshop ? (
              <p className="text-sm leading-snug text-[#e6edf0]/85">
                <span className={`${DISPLAY} font-bold ${tone.text}`}>
                  The starter stays as it is.
                </span>{" "}
                Build your own {info.short} decks under Your decks.
              </p>
            ) : (
              <p className="text-sm leading-snug text-[#e6edf0]/85">
                <span
                  className={`${DISPLAY} block text-base font-bold ${tone.text}`}
                >
                  Buy the Workshop
                </span>
                This deck is locked. The {info.short} Workshop costs{" "}
                {WORKSHOP_COST} Scrap in its faction tree, and opens your own{" "}
                {info.short} decks. Ranked battles pay Scrap.
              </p>
            )}
          </div>
        </div>
        <ul
          data-testid="hp-starter-cards"
          className="grid grid-cols-4 gap-2 sm:grid-cols-5"
        >
          {listed.map((id) => (
            <li
              key={id}
              data-testid={`hp-starter-card-${id}`}
              className="flex flex-col items-center gap-1"
            >
              <span className="relative block aspect-[3/4] w-full">
                <CardFace unit={id} size="hand" owner={null} />
              </span>
              <span
                className={`${DISPLAY} rounded-md bg-[#334155] px-2 text-sm leading-snug font-black text-[#e6edf0]`}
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
