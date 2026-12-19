import { DECK_RULES } from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { type DeckRef, isSlotOpen } from "@/lib/hardpoint/deck/choices";
import { coverOf } from "@/lib/hardpoint/deck/cover";
import { STARTER_BY_FACTION } from "@/lib/hardpoint/deck/presets";
import { deckProblems } from "@/lib/hardpoint/deck/rules";
import { recordLine } from "@/lib/hardpoint/match";
import { type Career, hasDecks } from "@/lib/hardpoint/ranked/career";
import { RANK, rankName } from "@/lib/hardpoint/ranked/ranks";
import type { DeckSlot } from "@/lib/hardpoint/save";
import { type Trees, ownedArsenal } from "@/lib/hardpoint/tree/tree";
import FactionBadge from "../faction/FactionBadge";
import { factionStyle } from "../faction/factionStyle";
import { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import UpgradesRow from "../tree/UpgradesRow";
import DeckCover from "./DeckCover";

interface DeckSlotsProps {
  decks: readonly DeckSlot[];
  career: Career;
  /** The deck you play with: it says "In use". */
  selectedDeck: DeckRef;
  onEdit: (slot: number) => void;
  onViewStarter: (faction: FactionId) => void;
  /** The faction you play now: its next special card shows. */
  faction: FactionId;
  scrap: number;
  trees: Trees;
  onUpgrades: () => void;
  onBack: () => void;
}

const CARD = `flex w-full touch-manipulation items-start gap-3 rounded-[6px] border bg-[#0a1017]/75 p-4 text-left transition-colors active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`;

/** A deck's cover in the list: a small upright picture (0.82.0). */
const THUMB =
  "h-[4.5rem] w-14 shrink-0 overflow-hidden rounded-[4px] border border-white/15";

const TITLE = `${DISPLAY} text-2xl leading-none font-bold text-white`;

/** "Ready", "View": words at a row's right edge. */
const SIDE_WORD = `${DISPLAY} shrink-0 text-lg leading-none font-semibold`;

/**
 * Your decks: the ones you build first, then the way to the Upgrades page,
 * each unlocked faction's starter (read-only; it can be copied), and the
 * factions still to join. The deck you play with says so.
 */
export default function DeckSlots({
  decks,
  career,
  selectedDeck,
  onEdit,
  onViewStarter,
  faction,
  scrap,
  trees,
  onUpgrades,
  onBack,
}: DeckSlotsProps) {
  const isOpen = hasDecks(career);
  const locked = FACTION_IDS.filter((f) => !career.unlocked.includes(f));
  return (
    <main
      data-testid="hp-decks"
      className={`flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-7 md:max-w-4xl md:gap-9 hp-wide:max-w-6xl">
        <ScreenHeader title="Decks" onBack={onBack} />

        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>Your decks</h2>
          <p className="text-sm leading-snug text-[#a9b4c2]">
            {isOpen
              ? `${DECK_RULES.size} cards, up to ${DECK_RULES.maxCopies} of each, from one faction and Neutral.`
              : `You can build your own decks from ${rankName(RANK.corporal)}.`}
          </p>
          {isOpen && (
            <ul className="flex flex-col gap-3 md:grid md:grid-cols-2 hp-wide:grid-cols-3">
              {decks.map((deck, i) => (
                <li key={i}>
                  <OwnDeck
                    deck={deck}
                    index={i}
                    isOpen={isSlotOpen(deck, career)}
                    isInUse={selectedDeck === i}
                    trees={trees}
                    onEdit={onEdit}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <UpgradesRow
          testId="hp-decks-upgrades"
          faction={faction}
          scrap={scrap}
          trees={trees}
          onOpen={onUpgrades}
        />

        <section className="flex flex-col gap-3">
          <h2 className={SECTION_TITLE}>Starter decks</h2>
          <ul className="flex flex-col gap-3 md:grid md:grid-cols-2">
            {career.unlocked.map((f) => {
              const preset = STARTER_BY_FACTION[f];
              const isInUse = selectedDeck === f;
              return (
                <li key={f}>
                  <button
                    type="button"
                    data-testid={`hp-deck-starter-${f}`}
                    data-faction={f}
                    data-used={isInUse}
                    onClick={() => onViewStarter(f)}
                    aria-label={`${preset.name}, ${FACTIONS[f].name} starter${isInUse ? ", in use" : ""}. View.`}
                    className={`${CARD} ${factionStyle(f).border}`}
                  >
                    <DeckCover
                      card={coverOf(preset.cards, null)}
                      faction={f}
                      className={THUMB}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`${TITLE} min-w-0 truncate pb-1`}>
                          {preset.name}
                        </span>
                        <span className={`${SIDE_WORD} text-white`}>
                          {isInUse ? "✓ In use" : "View"}
                        </span>
                      </span>
                      <span className="text-sm leading-snug text-[#a9b4c2]">
                        {FACTIONS[f].name} starter
                        {isOpen ? ". Copy it to change it." : ""}
                      </span>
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
            <p className="text-sm leading-snug text-[#a9b4c2]">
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
  /** Its faction has joined you (else it can't be brought). */
  isOpen: boolean;
  isInUse: boolean;
  trees: Trees;
  onEdit: (slot: number) => void;
}

/** One of your own decks: name, faction, whether it can play. */
function OwnDeck({
  deck,
  index,
  isOpen,
  isInUse,
  trees,
  onEdit,
}: OwnDeckProps) {
  const isEmpty = deck.cards.length === 0;
  const problems = deckProblems(
    deck.cards,
    deck.faction,
    ownedArsenal(trees[deck.faction])
  );
  const isValid = problems.length === 0;
  const played = deck.record.won + deck.record.lost > 0;
  const { name } = FACTIONS[deck.faction];
  const state = !isOpen
    ? "Locked"
    : isEmpty
      ? "Empty"
      : !isValid
        ? "Unfinished"
        : isInUse
          ? "✓ In use"
          : "Ready";
  return (
    <button
      type="button"
      data-testid={`hp-deck-slot-${index}`}
      data-valid={isValid}
      data-open={isOpen}
      data-used={isInUse}
      onClick={() => onEdit(index)}
      data-faction={deck.faction}
      aria-label={`${deck.name}${isEmpty ? "" : `, ${name}`}, ${state.replace("✓ ", "").toLowerCase()}. ${isEmpty ? "Build" : "Edit"}.`}
      className={`${CARD} ${
        isEmpty ? "border-white/15" : factionStyle(deck.faction).border
      } ${isOpen ? "" : "opacity-60"}`}
    >
      <DeckCover
        card={coverOf(deck.cards, deck.cover)}
        faction={deck.faction}
        className={THUMB}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`${TITLE} min-w-0 truncate pb-1`}>{deck.name}</span>
          <span
            className={`${SIDE_WORD} ${
              !isOpen || isEmpty
                ? "text-[#a9b4c2]"
                : isValid
                  ? "text-white"
                  : "text-[#ff8a80]"
            }`}
          >
            {state}
          </span>
        </span>
        <span className="text-sm leading-snug text-[#a9b4c2]">
          {isEmpty
            ? "Build a deck here."
            : `${name} · ${deck.cards.length} of ${DECK_RULES.size} cards${
                played ? ` · ${recordLine(deck.record)}` : ""
              }`}
        </span>
        {isOpen && !isValid && !isEmpty && (
          <span className="text-sm leading-snug text-[#ff8a80]">
            {problems[0]}
          </span>
        )}
        {!isOpen && !isEmpty && (
          <span className="text-sm leading-snug text-[#a9b4c2]">
            The {FACTIONS[deck.faction].short} haven&apos;t joined you. Edit it
            to move it to a faction you have.
          </span>
        )}
      </span>
    </button>
  );
}
