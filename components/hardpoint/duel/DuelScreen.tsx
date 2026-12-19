import { RULES } from "@/lib/hardpoint/battle/cards";
import type { DeckChoice, DeckRef } from "@/lib/hardpoint/deck/choices";
import type { DuelFoe } from "@/lib/hardpoint/duel/deck";
import type { DuelResult } from "@/lib/hardpoint/duel/match";
import type { Duels } from "@/lib/hardpoint/duel/record";
import { recordLine } from "@/lib/hardpoint/match";
import { rankName, sharpnessAt } from "@/lib/hardpoint/ranked/ranks";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import DeckPicker from "../menu/DeckPicker";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED } from "../menu/look";
import PictureCard from "../menu/PictureCard";
import ScreenHeader from "../menu/ScreenHeader";
import RankBadge from "../ranked/RankBadge";
import SharpnessPips from "../ranked/SharpnessPips";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import Debrief from "../contracts/Debrief";
import { pilotOf } from "./pilot";
import ShareAsk from "./ShareAsk";
import ShareSection from "./ShareSection";
import { tallyLine } from "./words";

interface DuelScreenProps {
  duels: Duels;
  foe: DuelFoe | null;
  isLooking: boolean;
  /** Other players' decks couldn't be reached. */
  isOffline: boolean;
  isRefused: boolean;
  /** The duel just fought. */
  last: DuelResult | null;
  choices: readonly DeckChoice[];
  selectedDeck: DeckRef;
  /** Why the selected deck can't play, if it can't. */
  trouble?: string | null;
  /** Others meet your deck with its heaviest cards swapped (0.61.0). */
  isLightened?: boolean;
  onSelectDeck: (ref: DeckRef) => void;
  onEditDecks: () => void;
  onFight: (foe: DuelFoe) => void;
  onSomeoneElse: () => void;
  onShare: (isSharing: boolean) => void;
  onRename: () => void;
  onBack: () => void;
}

/**
 * Duels (0.48.0): one opponent at a time, who it is and whose deck, the deck
 * you bring, and what you share. Opponents can't be searched or listed; a
 * house deck says it is one.
 */
export default function DuelScreen({
  duels,
  foe,
  isLooking,
  isOffline,
  isRefused,
  last,
  choices,
  selectedDeck,
  trouble,
  isLightened = false,
  onSelectDeck,
  onEditDecks,
  onFight,
  onSomeoneElse,
  onShare,
  onRename,
  onBack,
}: DuelScreenProps) {
  const deck = choices.find((c) => c.ref === selectedDeck && c.isReady);
  const { news, record } = duels;
  const hasNews = news.held + news.lost > 0;

  return (
    <main
      data-testid="hp-duels"
      className={`flex h-full w-full justify-center sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:h-auto sm:max-h-full sm:max-w-xl md:max-w-5xl md:gap-5">
        <ScreenHeader title="Duels" onBack={onBack}>
          {record.won + record.lost > 0 && (
            <span
              data-testid="hp-duel-record"
              className={`shrink-0 text-sm md:text-base ${MUTED}`}
            >
              You: {recordLine(record)}
            </span>
          )}
        </ScreenHeader>
        <div className="-mt-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-3 sm:flex-initial md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-5">
          {(last || hasNews) && (
            <div
              role="status"
              className="flex shrink-0 flex-col gap-1 border-y border-white/15 py-3 text-base leading-snug md:col-span-2 md:text-lg"
            >
              {last && (
                <p data-testid="hp-duel-last">
                  {last.isWin
                    ? `You beat ${last.callsign}.`
                    : `${last.callsign} won that one.`}
                  {last.scrap > 0 && ` +${last.scrap} Scrap`}
                </p>
              )}
              {last && (
                <Debrief
                  rewards={last.rewards}
                  className="mt-2 border-t border-white/15"
                />
              )}
              {hasNews && (
                <p data-testid="hp-duel-news">
                  While you were away your deck fought other players:{" "}
                  <span className="font-semibold">{tallyLine(news)}</span>.
                </p>
              )}
            </div>
          )}
          <section aria-labelledby="hp-duel-name" className="flex flex-col">
            {foe ? (
              <FoeCard
                foe={foe}
                isOffline={isOffline}
                isLooking={isLooking}
                onSomeoneElse={onSomeoneElse}
              />
            ) : (
              <div className="flex min-h-72 flex-1 items-center justify-center rounded-[6px] border border-white/15 md:min-h-[26rem] [@media(max-height:480px)]:min-h-60">
                <p id="hp-duel-name" className={MUTED}>
                  Looking for a deck near your rank
                </p>
              </div>
            )}
          </section>
          <div className="flex flex-col gap-5">
            <DeckPicker
              title="Your deck"
              choices={choices}
              selected={selectedDeck}
              trouble={trouble}
              onSelect={onSelectDeck}
              onEditDecks={onEditDecks}
            />
            <ShareSection
              duels={duels}
              isRefused={isRefused}
              isLightened={isLightened}
              onToggle={() => onShare(!duels.isSharing)}
              onRename={onRename}
            />
          </div>
        </div>
        <button
          type="button"
          data-testid="hp-duel-fight"
          disabled={!deck || !foe}
          onClick={() => foe && onFight(foe)}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-[1.75rem] font-semibold disabled:opacity-40 md:min-h-16 md:text-3xl [@media(max-height:480px)]:min-h-12`}
        >
          {deck ? "Fight" : "Pick a ready deck"}
        </button>
      </div>
      {!duels.isAsked && <ShareAsk onAnswer={onShare} />}
    </main>
  );
}

interface FoeCardProps {
  foe: DuelFoe;
  isOffline: boolean;
  isLooking: boolean;
  onSomeoneElse: () => void;
}

/** Who is up next: their callsign, rank and Walker, and whose deck it is. */
function FoeCard({ foe, isOffline, isLooking, onSomeoneElse }: FoeCardProps) {
  const pilot = pilotOf(foe);
  const sharp = sharpnessAt(foe.rank);
  const tone = factionStyle(foe.faction);
  const isHouse = foe.id === null;
  return (
    <div
      data-testid="hp-duel-foe"
      data-house={isHouse}
      data-faction={foe.faction}
      className={`flex flex-1 flex-col overflow-hidden rounded-[6px] border ${tone.border}`}
    >
      <PictureCard
        shows="walker"
        who={pilot.who}
        stage={pilot.stage}
        className="flex min-h-72 flex-1 flex-col md:min-h-[26rem] [@media(max-height:480px)]:min-h-60"
      >
        <div className="flex max-w-[62%] flex-1 flex-col items-start gap-1 p-4 md:max-w-[58%] md:p-5">
          <p data-testid="hp-duel-whose" className={`text-sm ${MUTED}`}>
            {isHouse ? "House deck" : "Another player's deck"}
          </p>
          <h2 id="hp-duel-name" className={`${HEADING} text-4xl md:text-6xl`}>
            {pilot.name}
          </h2>
          <p className="flex items-center gap-2 text-sm md:text-base">
            <RankBadge
              rank={foe.rank}
              className={`size-9 shrink-0 ${NEON_VAR[foe.faction]}`}
            />
            {rankName(foe.rank)}
          </p>
          <p className="text-sm md:text-base">
            <FactionName faction={foe.faction} isFull className="text-[1em]" />
          </p>
          <div className="mt-auto flex flex-col gap-1.5 pt-4 text-sm leading-tight">
            <span className="flex items-center gap-2.5">
              <SharpnessPips pips={sharp.pips} />
              {sharp.label}
            </span>
            {sharp.walkerHull !== RULES.walkerHull && (
              <span>Walker {sharp.walkerHull} hull</span>
            )}
            {pilot.wears && <span>{pilot.wears}</span>}
          </div>
        </div>
      </PictureCard>
      <div className="flex items-center gap-3 border-t border-white/15 py-2 pr-2 pl-4 md:pl-5">
        <p className={`min-w-0 flex-1 text-sm leading-snug ${MUTED}`}>
          {isHouse && isOffline
            ? "Other players' decks can't be reached right now, so this is one of ours."
            : pilot.note}
        </p>
        <button
          type="button"
          data-testid="hp-duel-next"
          disabled={isLooking}
          onClick={onSomeoneElse}
          className={`${GHOST_BUTTON} min-h-11 shrink-0 px-3 text-sm disabled:opacity-50 md:min-h-12 md:text-base`}
        >
          Someone else
        </button>
      </div>
    </div>
  );
}
