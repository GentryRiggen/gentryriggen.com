import { DECK_RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { isSlotOpen } from "@/lib/hardpoint/deck/choices";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { deckProblems } from "@/lib/hardpoint/deck/rules";
import { recordLine } from "@/lib/hardpoint/match";
import { type Career, hasWorkshop } from "@/lib/hardpoint/ranked/career";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import type { DeckSlot } from "@/lib/hardpoint/save";
import { WORKSHOP_COST } from "@/lib/hardpoint/tree/catalog";
import { type Trees, fieldedOf, ownedArsenal } from "@/lib/hardpoint/tree/tree";
import type { CardId } from "@/lib/hardpoint/battle/types";
import FactionBadge from "../faction/FactionBadge";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import ScrapIcon from "../tree/ScrapIcon";
import LockIcon from "./LockIcon";

interface DeckSlotsProps {
  decks: readonly DeckSlot[];
  career: Career;
  onEdit: (slot: number) => void;
  onViewStarter: (faction: FactionId) => void;
  /** Each faction's Scrap (0.17.0). */
  trees: Trees;
  /** Opens a faction's tree (where its Workshop is bought). */
  onOpenTree: (faction: FactionId) => void;
  onBack: () => void;
}

const CARD = `flex w-full touch-manipulation items-start gap-3 rounded-[4px] border bg-[#08090c] p-4 text-left transition-colors active:bg-[#12151b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`;

const TITLE = `${DISPLAY} text-2xl leading-none font-bold text-white`;

/** "Ready", "View": words at a row's right edge. */
const SIDE_WORD = `${DISPLAY} shrink-0 text-lg leading-none font-semibold`;

/**
 * Your decks (0.15.0): each unlocked faction's starter (read-only, under a
 * lock until that faction's Workshop is bought), then your own decks once
 * any faction has one, the faction trees (0.17.0), then the factions
 * still to join.
 */
export default function DeckSlots({
  decks,
  career,
  onEdit,
  onViewStarter,
  trees,
  onOpenTree,
  onBack,
}: DeckSlotsProps) {
  const hasAnyWorkshop = career.workshop.length > 0;
  const locked = FACTION_IDS.filter((f) => !career.unlocked.includes(f));
  const first = career.first ?? "brass";
  return (
    <main
      data-testid="hp-decks"
      className={`flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-7 md:max-w-4xl md:gap-9 hp-wide:max-w-6xl">
        <ScreenHeader title="Your decks" onBack={onBack} />

        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>Starter decks</h2>
          <ul className="flex flex-col gap-3 md:grid md:grid-cols-2">
            {career.unlocked.map((f) => {
              const preset = STARTER_BY_FACTION[f];
              const tone = factionStyle(f);
              const isOpen = hasWorkshop(career, f);
              const ladder = career.ladders[f];
              return (
                <li key={f}>
                  <button
                    type="button"
                    data-testid={`hp-deck-starter-${f}`}
                    data-faction={f}
                    data-locked={!isOpen}
                    onClick={() => onViewStarter(f)}
                    aria-label={`${preset.name}, ${FACTIONS[f].name} starter${isOpen ? "" : ", locked"}. View.`}
                    className={`${CARD} ${tone.border}`}
                  >
                    <FactionEmblem faction={f} weight={1} className="size-9" />
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`${TITLE} min-w-0 truncate pb-1`}>
                          {preset.name}
                        </span>
                        <span className={`${SIDE_WORD} text-white`}>View</span>
                      </span>
                      <span className="text-sm leading-snug text-[#98a2b0]">
                        {FACTIONS[f].name} · {rankName(ladder.rank)} ·{" "}
                        {preset.cards.length}/{DECK_RULES.size} cards
                      </span>
                      <span className="flex gap-1.5 text-sm leading-snug text-[#98a2b0]">
                        {!isOpen && <LockIcon className="mt-0.5 size-3.5" />}
                        {isOpen
                          ? "Starter: always as it is."
                          : `Locked. Buy the ${FACTIONS[f].short} Workshop (${WORKSHOP_COST} Scrap) in its faction tree to build your own.`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>Your own decks</h2>
          {hasAnyWorkshop ? (
            <>
              <p className="text-sm leading-snug text-[#98a2b0]">
                {DECK_RULES.size} cards, at most {DECK_RULES.maxCopies} of each,
                from one faction plus Neutral cards, with no more tier 2 and
                tier 3 cards than the faction&apos;s Clearance allows.
              </p>
              <ul className="flex flex-col gap-3 md:grid md:grid-cols-2 hp-wide:grid-cols-3">
                {decks.map((deck, i) => (
                  <li key={i}>
                    <OwnDeck
                      deck={deck}
                      index={i}
                      isOpen={isSlotOpen(deck, career)}
                      clearance={fieldedOf(career, trees, deck.faction)}
                      owned={ownedArsenal(trees[deck.faction])}
                      onEdit={onEdit}
                    />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <button
              type="button"
              data-testid="hp-workshop-locked"
              onClick={() => onOpenTree(first)}
              className={`${CARD} border-[#262b33]`}
            >
              <LockIcon className="m-1 size-7 text-[#98a2b0]" />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={TITLE}>Buy the Workshop</span>
                  <span className={`${SIDE_WORD} text-white`}>Tree</span>
                </span>
                <span className="text-sm leading-snug text-[#98a2b0]">
                  {WORKSHOP_COST} Scrap in the {FACTIONS[first].short} faction
                  tree opens your own decks. Ranked battles pay Scrap.
                </span>
              </span>
            </button>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>Faction trees</h2>
          <ul className="flex flex-col">
            {career.unlocked.map((f) => {
              return (
                <li key={f}>
                  <button
                    type="button"
                    data-testid={`hp-decks-tree-${f}`}
                    onClick={() => onOpenTree(f)}
                    aria-label={`${FACTIONS[f].name} faction tree: ${trees[f].scrap} Scrap`}
                    className="flex min-h-14 w-full touch-manipulation items-center gap-3 border-b border-[#262b33] py-2 text-left transition-colors active:bg-[#12151b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <FactionEmblem
                      faction={f}
                      weight={1}
                      className="mx-1 size-7"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span
                        className={`${DISPLAY} text-xl leading-none font-semibold text-white`}
                      >
                        {FACTIONS[f].name}
                      </span>
                      <span className="text-xs text-[#98a2b0]">
                        {hasWorkshop(career, f)
                          ? `Workshop built · Clearance ${fieldedOf(career, trees, f)}`
                          : "No Workshop yet"}
                      </span>
                    </span>
                    <ScrapIcon className="size-5" />
                    <span
                      className={`${DISPLAY} text-2xl leading-none font-bold text-white tabular-nums`}
                    >
                      {trees[f].scrap}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {locked.length > 0 && (
          <section
            data-testid="hp-decks-locked"
            className="flex flex-col gap-2 pb-2"
          >
            <h2 className={SECTION_TITLE}>Still to join</h2>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {locked.map((f) => (
                <FactionBadge
                  key={f}
                  faction={f}
                  isFull
                  className="opacity-60"
                />
              ))}
            </p>
            <p className="text-sm leading-snug text-[#98a2b0]">
              Reach Sergeant, Captain and General with any faction and the
              others come to you, one at a time.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

interface OwnDeckProps {
  deck: DeckSlot;
  index: number;
  /** Its faction's decks may be edited (else it can't be brought). */
  isOpen: boolean;
  /** Its faction's fielded Clearance (0.19.0). */
  clearance: number;
  /** Its faction's unique cards you own (0.22.0). */
  owned: readonly CardId[];
  onEdit: (slot: number) => void;
}

/** One of your own decks: name, faction, whether it can play. */
function OwnDeck({
  deck,
  index,
  isOpen,
  clearance,
  owned,
  onEdit,
}: OwnDeckProps) {
  const problems = deckProblems(deck.cards, deck.faction, clearance, owned);
  const tone = factionStyle(deck.faction);
  const isValid = problems.length === 0;
  const played = deck.record.won + deck.record.lost > 0;
  return (
    <button
      type="button"
      data-testid={`hp-deck-slot-${index}`}
      data-valid={isValid}
      data-open={isOpen}
      onClick={() => onEdit(index)}
      data-faction={deck.faction}
      aria-label={`${deck.name}, ${FACTIONS[deck.faction].name}, ${
        !isOpen ? "locked" : isValid ? "ready" : "needs fixing"
      }. Edit.`}
      className={`${CARD} ${tone.border} ${isOpen ? "" : "opacity-60"}`}
    >
      <FactionEmblem faction={deck.faction} weight={1} className="size-9" />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`${TITLE} min-w-0 truncate pb-1`}>{deck.name}</span>
          <span
            className={`${SIDE_WORD} ${
              !isOpen
                ? "text-[#98a2b0]"
                : isValid
                  ? "text-white"
                  : "text-[#ff5c86]"
            }`}
          >
            {!isOpen ? "Locked" : isValid ? "Ready" : "Needs fixing"}
          </span>
        </span>
        <span className="text-sm leading-snug text-[#98a2b0]">
          {FACTIONS[deck.faction].name} · {deck.cards.length}/{DECK_RULES.size}{" "}
          cards
          {played ? ` · ${recordLine(deck.record)}` : ""}
        </span>
        {isOpen && !isValid && (
          <span className="text-sm leading-snug text-[#ff5c86]">
            {problems[0]}
          </span>
        )}
        {!isOpen && (
          <span className="text-sm leading-snug text-[#98a2b0]">
            Its faction can&apos;t be edited yet. Edit it to move it to one that
            can.
          </span>
        )}
      </span>
    </button>
  );
}
