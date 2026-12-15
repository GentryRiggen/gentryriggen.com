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

const CARD = `flex w-full touch-manipulation flex-col gap-2 overflow-hidden rounded-[4px] border bg-[#08090c]/90 p-4 text-left shadow-[0_10px_30px_rgba(0,0,0,.45)] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]`;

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
      <div className="flex h-fit w-full max-w-md flex-col gap-4 md:max-w-4xl md:gap-5">
        <ScreenHeader title="Your decks" onBack={onBack} />

        <section className="flex flex-col gap-2">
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
                    className={`${CARD} active:bg-[#243140] ${tone.border}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`-mx-4 -mt-4 mb-0.5 block h-1.5 ${tone.header}`}
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={`${DISPLAY} flex min-w-0 items-center gap-1.5 text-xl font-bold text-[#eef2f7]`}
                      >
                        <LockIcon className={`size-4 ${tone.text}`} />
                        <span className="truncate">{preset.name}</span>
                      </span>
                      <span
                        className={`${DISPLAY} shrink-0 text-sm font-bold text-[#1dffb0]`}
                      >
                        ✓ Ready
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <FactionBadge faction={f} isFull />
                      <span className="text-sm text-[#eef2f7]/70">
                        {rankName(ladder.rank)} · {preset.cards.length}/
                        {DECK_RULES.size} cards
                      </span>
                    </span>
                    <span className="text-sm text-[#eef2f7]/70">
                      {isOpen
                        ? "Starter: always as it is."
                        : `Locked. Buy the ${FACTIONS[f].short} Workshop (${WORKSHOP_COST} Scrap) in its faction tree to build your own.`}
                    </span>
                    <span
                      className={`${DISPLAY} self-end text-sm font-bold text-[#dfe6f2]`}
                    >
                      View ›
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className={SECTION_TITLE}>Your own decks</h2>
          {hasAnyWorkshop ? (
            <>
              <p className="text-sm text-[#eef2f7]/75">
                {DECK_RULES.size} cards, at most {DECK_RULES.maxCopies} of each,
                from one faction plus Neutral cards, with no more tier 2 and
                tier 3 cards than the faction&apos;s Clearance allows.
              </p>
              <ul className="flex flex-col gap-3 md:grid md:grid-cols-3">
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
              className="flex touch-manipulation items-start gap-3 rounded-[4px] border border-dashed border-[#262b33] bg-[#000000]/60 p-4 text-left transition-colors active:bg-[#08090c] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[4px] border border-[#3a414c] text-[#98a2b0]">
                <LockIcon className="size-5" />
              </span>
              <span className="flex-1 text-sm leading-snug text-[#eef2f7]/75">
                <span
                  className={`${DISPLAY} block text-base font-bold text-[#eef2f7]`}
                >
                  Buy the Workshop
                </span>
                {WORKSHOP_COST} Scrap in the {FACTIONS[first].short} faction
                tree opens your own decks. Ranked battles pay Scrap.
              </span>
              <span
                className={`${DISPLAY} self-center text-sm font-bold text-[#dfe6f2]`}
              >
                Tree ›
              </span>
            </button>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className={SECTION_TITLE}>Faction trees</h2>
          <ul className="flex flex-col gap-2">
            {career.unlocked.map((f) => {
              const tone = factionStyle(f);
              return (
                <li key={f}>
                  <button
                    type="button"
                    data-testid={`hp-decks-tree-${f}`}
                    onClick={() => onOpenTree(f)}
                    aria-label={`${FACTIONS[f].name} faction tree: ${trees[f].scrap} Scrap`}
                    className={`flex min-h-14 w-full touch-manipulation items-center gap-3 rounded-[4px] border bg-[#08090c]/70 px-3 py-2 text-left transition-colors active:bg-[#2a1d08] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2] ${tone.border}`}
                  >
                    <FactionBadge faction={f} isFull />
                    <span className="flex-1 text-xs text-[#eef2f7]/60">
                      {hasWorkshop(career, f)
                        ? `Workshop built · Clearance ${fieldedOf(career, trees, f)}`
                        : "No Workshop yet"}
                    </span>
                    <ScrapIcon className="size-5" />
                    <span
                      className={`${DISPLAY} text-xl font-black text-[#ffd400] tabular-nums`}
                    >
                      {trees[f].scrap}
                    </span>
                    <span
                      className={`${DISPLAY} text-lg font-bold text-[#dfe6f2]`}
                    >
                      ›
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
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-[#eef2f7]/60">
              {locked.map((f) => (
                <FactionBadge
                  key={f}
                  faction={f}
                  isFull
                  className="opacity-60"
                />
              ))}
            </p>
            <p className="text-xs text-[#eef2f7]/55">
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
      className={`${CARD} active:bg-[#243140] ${tone.border} ${isOpen ? "" : "opacity-60"}`}
    >
      <span
        aria-hidden="true"
        className={`-mx-4 -mt-4 mb-0.5 block h-1.5 ${tone.header}`}
      />
      <span className="flex items-baseline justify-between gap-2">
        <span
          className={`${DISPLAY} min-w-0 truncate text-xl font-bold text-[#eef2f7]`}
        >
          {deck.name}
        </span>
        <span
          className={`${DISPLAY} shrink-0 text-sm font-bold ${
            !isOpen
              ? "text-[#98a2b0]"
              : isValid
                ? "text-[#1dffb0]"
                : "text-[#ff5c86]"
          }`}
        >
          {!isOpen ? "Locked" : isValid ? "✓ Ready" : "Needs fixing"}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        <FactionBadge faction={deck.faction} isFull />
        <span className="text-sm text-[#eef2f7]/70">
          {deck.cards.length}/{DECK_RULES.size} cards
          {played ? ` · ${recordLine(deck.record)}` : ""}
        </span>
      </span>
      {isOpen && !isValid && (
        <span className="text-sm text-[#ff5c86]/90">{problems[0]}</span>
      )}
      {!isOpen && (
        <span className="text-sm text-[#eef2f7]/70">
          Its faction can&apos;t be edited yet. Edit it to move it to one that
          can.
        </span>
      )}
      <span className={`${DISPLAY} self-end text-sm font-bold text-[#dfe6f2]`}>
        Edit ›
      </span>
    </button>
  );
}
