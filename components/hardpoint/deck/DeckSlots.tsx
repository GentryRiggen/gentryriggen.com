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

const CARD = `flex w-full touch-manipulation flex-col gap-2 overflow-hidden rounded-2xl border-2 bg-[#1a232d]/90 p-4 text-left shadow-[0_10px_30px_rgba(0,0,0,.45)] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`;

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
                        className={`${DISPLAY} flex min-w-0 items-center gap-1.5 text-xl font-bold text-[#e6edf0]`}
                      >
                        <LockIcon className={`size-4 ${tone.text}`} />
                        <span className="truncate">{preset.name}</span>
                      </span>
                      <span
                        className={`${DISPLAY} shrink-0 text-sm font-bold text-[#86efac]`}
                      >
                        ✓ Ready
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <FactionBadge faction={f} isFull />
                      <span className="text-sm text-[#e6edf0]/70">
                        {rankName(ladder.rank)} · {preset.cards.length}/
                        {DECK_RULES.size} cards
                      </span>
                    </span>
                    <span className="text-sm text-[#e6edf0]/70">
                      {isOpen
                        ? "Starter: always as it is."
                        : `Locked. Buy the ${FACTIONS[f].short} Workshop (${WORKSHOP_COST} Scrap) in its faction tree to build your own.`}
                    </span>
                    <span
                      className={`${DISPLAY} self-end text-sm font-bold text-[#7dd3fc]`}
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
              <p className="text-sm text-[#e6edf0]/75">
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
              className="flex touch-manipulation items-start gap-3 rounded-2xl border-2 border-dashed border-[#334155] bg-[#0b0f14]/60 p-4 text-left transition-colors active:bg-[#1a232d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#475569] text-[#94a3b8]">
                <LockIcon className="size-5" />
              </span>
              <span className="flex-1 text-sm leading-snug text-[#e6edf0]/75">
                <span
                  className={`${DISPLAY} block text-base font-bold text-[#e6edf0]`}
                >
                  Buy the Workshop
                </span>
                {WORKSHOP_COST} Scrap in the {FACTIONS[first].short} faction
                tree opens your own decks. Ranked battles pay Scrap.
              </span>
              <span
                className={`${DISPLAY} self-center text-sm font-bold text-[#7dd3fc]`}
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
                    className={`flex min-h-14 w-full touch-manipulation items-center gap-3 rounded-2xl border-2 bg-[#1a1408]/70 px-3 py-2 text-left transition-colors active:bg-[#2a1d08] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${tone.border}`}
                  >
                    <FactionBadge faction={f} isFull />
                    <span className="flex-1 text-xs text-[#e6edf0]/60">
                      {hasWorkshop(career, f)
                        ? `Workshop built · Clearance ${fieldedOf(career, trees, f)}`
                        : "No Workshop yet"}
                    </span>
                    <ScrapIcon className="size-5" />
                    <span
                      className={`${DISPLAY} text-xl font-black text-[#f2cf7a] tabular-nums`}
                    >
                      {trees[f].scrap}
                    </span>
                    <span
                      className={`${DISPLAY} text-lg font-bold text-[#7dd3fc]`}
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
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-[#e6edf0]/60">
              {locked.map((f) => (
                <FactionBadge
                  key={f}
                  faction={f}
                  isFull
                  className="opacity-60"
                />
              ))}
            </p>
            <p className="text-xs text-[#e6edf0]/55">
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
          className={`${DISPLAY} min-w-0 truncate text-xl font-bold text-[#e6edf0]`}
        >
          {deck.name}
        </span>
        <span
          className={`${DISPLAY} shrink-0 text-sm font-bold ${
            !isOpen
              ? "text-[#94a3b8]"
              : isValid
                ? "text-[#86efac]"
                : "text-[#fca5a5]"
          }`}
        >
          {!isOpen ? "Locked" : isValid ? "✓ Ready" : "Needs fixing"}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        <FactionBadge faction={deck.faction} isFull />
        <span className="text-sm text-[#e6edf0]/70">
          {deck.cards.length}/{DECK_RULES.size} cards
          {played ? ` · ${recordLine(deck.record)}` : ""}
        </span>
      </span>
      {isOpen && !isValid && (
        <span className="text-sm text-[#fca5a5]/90">{problems[0]}</span>
      )}
      {!isOpen && (
        <span className="text-sm text-[#e6edf0]/70">
          Its faction can&apos;t be edited yet. Edit it to move it to one that
          can.
        </span>
      )}
      <span className={`${DISPLAY} self-end text-sm font-bold text-[#7dd3fc]`}>
        Edit ›
      </span>
    </button>
  );
}
