"use client";

import { useState } from "react";
import {
  CARD_IDS,
  DECK_RULES,
  DOCTRINES,
  DOCTRINE_NAMES,
  cardDef,
  costOf,
  doctrineOf,
} from "@/lib/hardpoint/battle/cards";
import type { CardId, Doctrine } from "@/lib/hardpoint/battle/types";
import {
  CURVE_COSTS,
  canAdd,
  copiesIn,
  copiesOf,
  deckProblems,
  doctrinesOf,
  manaCurve,
  sortedCards,
} from "@/lib/hardpoint/deck/rules";
import {
  DOCTRINE_UNLOCKS,
  isDoctrineOpen,
  rankName,
} from "@/lib/hardpoint/ranked/ranks";
import {
  DECK_NAME_MAX,
  type DeckSlot,
  cleanDeckName,
} from "@/lib/hardpoint/save";
import CardFace from "../battle/CardFace";
import ScreenHeader from "../menu/ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import DoctrineChip, { DOCTRINE_TONE } from "./DoctrineChip";

interface DeckEditorProps {
  deck: DeckSlot;
  /** Doctrines open on the ladder: the others show, greyed and locked. */
  unlocked: readonly Doctrine[];
  /** The name it gets back if the typed one is blank. */
  fallbackName: string;
  onSave: (deck: DeckSlot) => void;
  onCancel: () => void;
}

/** Bar heights for the mana curve, by count (8 or more fills it). */
const BAR = [
  "h-0",
  "h-[3px]",
  "h-[6px]",
  "h-[9px]",
  "h-[12px]",
  "h-[15px]",
  "h-[18px]",
  "h-[21px]",
  "h-[24px]",
] as const;

/** Cards of one doctrine, cheapest first. */
function poolOf(doctrine: Doctrine): CardId[] {
  return sortedCards(CARD_IDS.filter((id) => doctrineOf(id) === doctrine));
}

/** A small padlock. */
function LockIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path
        d="M5 7V5a3 3 0 0 1 6 0v2"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={3} y={7} width={10} height={8} rx={1.5} fill="currentColor" />
    </svg>
  );
}

interface CurveProps {
  cards: readonly CardId[];
}

/** How many cards cost 1, 2, 3, 4 and 5+: tiny bars. */
function Curve({ cards }: CurveProps) {
  const curve = manaCurve(cards);
  return (
    <div
      data-testid="hp-deck-curve"
      aria-label={`Costs: ${curve.map((n, i) => `${n} at ${CURVE_COSTS[i]}`).join(", ")}`}
      className="flex items-end gap-1"
    >
      {curve.map((count, i) => (
        <span key={i} className="flex w-4 flex-col items-center gap-0.5">
          <span className="flex h-[24px] w-full items-end">
            <span
              className={`block w-full rounded-sm bg-[#ffc145] ${BAR[Math.min(count, BAR.length - 1)]}`}
            />
          </span>
          <span
            className={`${DISPLAY} text-[10px] leading-none font-bold text-[#e6edf0]/60`}
          >
            {CURVE_COSTS[i]}
            {i === CURVE_COSTS.length - 1 ? "+" : ""}
          </span>
        </span>
      ))}
    </div>
  );
}

/**
 * Builds one deck: doctrine tabs over a pool of big cards (tap to add, with
 * a copy count on each), the deck as a list (tap to take one out), its
 * count, doctrines and curve, and what still breaks the rules in plain
 * words. Save waits until the deck is legal. A locked doctrine's cards
 * show greyed with when they unlock. No glow or pulse tells the player
 * what to add: the counts and the problems are plain text.
 */
export default function DeckEditor({
  deck,
  unlocked,
  fallbackName,
  onSave,
  onCancel,
}: DeckEditorProps) {
  const [name, setName] = useState(deck.name);
  const [cards, setCards] = useState<CardId[]>([...deck.cards]);
  const [tab, setTab] = useState<Doctrine>(
    doctrinesOf(deck.cards)[0] ?? "assault"
  );
  const problems = deckProblems(cards, unlocked);
  const isValid = problems.length === 0;
  const doctrines = doctrinesOf(cards);
  const counts = copiesIn(cards);
  const listed = [...new Set(sortedCards(cards))];

  const handleAdd = (id: CardId) => {
    if (canAdd(cards, id, unlocked)) setCards([...cards, id]);
  };

  const handleRemove = (id: CardId) => {
    const at = cards.lastIndexOf(id);
    if (at >= 0) setCards([...cards.slice(0, at), ...cards.slice(at + 1)]);
  };

  const handleSave = () => {
    if (!isValid) return;
    onSave({ ...deck, name: cleanDeckName(name, fallbackName), cards });
  };

  return (
    <main
      data-testid="hp-deck-editor"
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-2 sm:max-w-2xl md:max-w-4xl">
        <ScreenHeader title="" backLabel="Cancel" onBack={onCancel}>
          <button
            type="button"
            data-testid="hp-deck-save"
            disabled={!isValid}
            onClick={handleSave}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-11 shrink-0 px-5 text-lg font-bold disabled:opacity-40`}
          >
            Save
          </button>
        </ScreenHeader>
        <label className="flex items-center gap-2">
          <span className="sr-only">Deck name</span>
          <input
            data-testid="hp-deck-name"
            value={name}
            maxLength={DECK_NAME_MAX}
            autoComplete="off"
            spellCheck={false}
            placeholder={fallbackName}
            onChange={(event) => setName(event.target.value)}
            className={`${DISPLAY} min-h-11 w-full min-w-0 rounded-xl border-2 border-[#334155] bg-[#0b0f14]/60 px-3 text-xl font-bold text-[#e6edf0] placeholder:text-[#e6edf0]/40 focus-visible:border-[#7dd3fc] focus-visible:outline-none`}
          />
        </label>
        <div className="flex items-center gap-3 rounded-2xl border-2 border-[#334155] bg-[#1a232d]/90 px-3 py-2">
          <span
            data-testid="hp-deck-count"
            className={`${DISPLAY} shrink-0 text-2xl leading-none font-black ${
              cards.length === DECK_RULES.size
                ? "text-[#86efac]"
                : "text-[#e6edf0]"
            }`}
          >
            {cards.length}
            <span className="text-sm opacity-60">/{DECK_RULES.size}</span>
          </span>
          <span
            data-testid="hp-deck-doctrines"
            aria-label={`Doctrines: ${doctrines.map((d) => DOCTRINE_NAMES[d]).join(", ") || "none yet"}`}
            className="flex min-w-0 flex-1 flex-wrap items-center gap-1"
          >
            {doctrines.map((d) => (
              <DoctrineChip
                key={d}
                doctrine={d}
                className={
                  doctrines.length > DECK_RULES.maxDoctrines
                    ? "ring-2 ring-[#f87171]"
                    : ""
                }
              />
            ))}
            {Array.from(
              {
                length: Math.max(0, DECK_RULES.maxDoctrines - doctrines.length),
              },
              (_, i) => (
                <span
                  key={`free-${i}`}
                  aria-hidden="true"
                  className={`${DISPLAY} rounded-md border border-dashed border-[#e6edf0]/30 px-1.5 py-0.5 text-xs leading-tight font-bold text-[#e6edf0]/40 uppercase`}
                >
                  Free
                </span>
              )
            )}
          </span>
          <Curve cards={cards} />
        </div>
        <ul
          data-testid="hp-deck-problems"
          aria-live="polite"
          className="min-h-5 text-sm leading-snug text-[#fca5a5]"
        >
          {isValid ? (
            <li className="text-[#86efac]">Ready to battle.</li>
          ) : (
            problems.map((p) => <li key={p}>{p}</li>)
          )}
        </ul>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2 md:grid md:grid-cols-[minmax(0,1fr)_17rem] md:items-start md:gap-4">
          <section
            aria-label="Cards"
            className="flex flex-col gap-2 md:col-start-1 md:row-start-1"
          >
            <div role="tablist" className="grid grid-cols-4 gap-1">
              {DOCTRINES.map((d) => {
                const isOpen = isDoctrineOpen(unlocked, d);
                return (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={tab === d}
                    aria-label={
                      isOpen
                        ? DOCTRINE_NAMES[d]
                        : `${DOCTRINE_NAMES[d]}, locked`
                    }
                    data-testid={`hp-tab-${d}`}
                    data-locked={!isOpen}
                    onClick={() => setTab(d)}
                    className={`${DISPLAY} flex min-h-11 min-w-0 touch-manipulation items-center justify-center gap-1 rounded-xl border-2 px-1 text-[13px] font-bold whitespace-nowrap uppercase sm:text-sm sm:tracking-wide focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                      tab === d
                        ? DOCTRINE_TONE[d]
                        : "border-[#334155] bg-[#1a232d]/70 text-[#e6edf0]/60"
                    }`}
                  >
                    {!isOpen && <LockIcon className="size-3.5 shrink-0" />}
                    {DOCTRINE_NAMES[d]}
                  </button>
                );
              })}
            </div>
            {!isDoctrineOpen(unlocked, tab) && (
              <p
                data-testid="hp-pool-locked"
                className="flex items-center gap-1.5 text-sm text-[#e6edf0]/75"
              >
                <LockIcon className="size-4 shrink-0" />
                {DOCTRINE_NAMES[tab]} unlocks at{" "}
                {rankName(DOCTRINE_UNLOCKS[tab])} on the ranked ladder.
              </p>
            )}
            <ul data-testid="hp-pool" className="grid grid-cols-4 gap-2">
              {poolOf(tab).map((id) => {
                const def = cardDef(id);
                const n = copiesOf(cards, id);
                const isOpen = isDoctrineOpen(unlocked, def.doctrine);
                const isAddable = canAdd(cards, id, unlocked);
                const unlockAt = rankName(DOCTRINE_UNLOCKS[def.doctrine]);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      data-testid={`hp-pool-${id}`}
                      data-locked={!isOpen}
                      aria-label={
                        isOpen
                          ? `${def.name}, costs ${costOf(id)}, ${n} of ${DECK_RULES.maxCopies} in deck${isAddable ? ". Add one." : ""}`
                          : `${def.name}, locked. Unlocks at ${unlockAt}.`
                      }
                      aria-disabled={!isAddable}
                      onClick={() => handleAdd(id)}
                      className={`flex w-full touch-manipulation flex-col gap-1 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                        isAddable ? "active:scale-[.97]" : ""
                      }`}
                    >
                      <span
                        className={`relative block aspect-[3/4] w-full transition-opacity ${
                          !isOpen
                            ? "opacity-40 brightness-75 grayscale"
                            : isAddable
                              ? ""
                              : "opacity-45"
                        }`}
                      >
                        {/* Hand-sized type on a phone, the big face on an iPad. */}
                        <span className="block h-full sm:hidden">
                          <CardFace unit={id} size="hand" />
                        </span>
                        <span className="hidden h-full sm:block">
                          <CardFace unit={id} size="large" />
                        </span>
                      </span>
                      {isOpen ? (
                        <span
                          data-testid={`hp-pool-count-${id}`}
                          className={`${DISPLAY} self-center rounded-md px-2 text-sm leading-snug font-black ${
                            n > 0
                              ? "bg-[#ffc145] text-[#1a1203]"
                              : "bg-[#334155] text-[#e6edf0]"
                          }`}
                        >
                          {n}/{DECK_RULES.maxCopies}
                        </span>
                      ) : (
                        <span
                          data-testid={`hp-pool-lock-${id}`}
                          className={`${DISPLAY} flex items-center justify-center gap-1 self-stretch rounded-md border border-[#e6edf0]/25 bg-[#0b0f14]/70 px-1 py-0.5 text-center text-[10px] leading-tight font-bold text-[#e6edf0]/80`}
                        >
                          <LockIcon className="size-3 shrink-0" />
                          <span>Unlocks at {unlockAt}</span>
                        </span>
                      )}
                      <span className="line-clamp-4 text-[10px] leading-snug text-[#e6edf0]/75 sm:text-[11px]">
                        {def.rule}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          {/* On a phone the deck sits above the pool as a strip that stays
              in view while you scroll the cards; on an iPad it's a column. */}
          <section
            aria-labelledby="hp-deck-list-title"
            data-testid="hp-deck-strip"
            className="sticky top-0 z-10 order-first flex flex-col gap-1 rounded-b-xl border-b-2 border-[#334155] bg-[#111820]/95 pt-1.5 pb-2 md:static md:pt-1 md:order-none md:col-start-2 md:row-start-1 md:gap-1.5 md:rounded-none md:border-0 md:bg-transparent md:pb-0"
          >
            <div className="relative z-[1] flex items-center justify-between gap-2">
              <h2
                id="hp-deck-list-title"
                className={`${DISPLAY} text-xs font-bold tracking-wide text-[#e6edf0]/70 uppercase md:text-sm`}
              >
                Your deck · tap to take out
              </h2>
              {cards.length > 0 && (
                <button
                  type="button"
                  data-testid="hp-deck-clear"
                  onClick={() => setCards([])}
                  className={`${DISPLAY} relative min-h-8 touch-manipulation rounded-lg px-2 text-sm font-bold text-[#7dd3fc] after:absolute after:inset-x-0 after:-inset-y-1.5 md:min-h-9 md:after:-inset-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
                >
                  Clear
                </button>
              )}
            </div>
            {listed.length === 0 && (
              <p className="text-sm text-[#e6edf0]/50">
                Empty. Tap cards to add them.
              </p>
            )}
            {/* Chips look 36px tall (40 on an iPad) so three rows fit the
                phone strip, but each takes taps over 44px: the hit area
                spills into the gaps between rows (after:), and the list's
                padding keeps the top and bottom rows' spill inside its
                scroll box. */}
            <ul
              data-testid="hp-deck-list"
              className="-mb-1 flex max-h-[8.25rem] flex-wrap gap-x-1 gap-y-2 overflow-y-auto overscroll-contain py-1 md:mb-0 md:max-h-none md:gap-1.5 md:overflow-visible md:py-0"
            >
              {listed.map((id) => {
                const def = cardDef(id);
                const n = counts.get(id) ?? 0;
                return (
                  <li key={id} className="md:w-full">
                    <button
                      type="button"
                      data-testid={`hp-deck-card-${id}`}
                      aria-label={`${def.name}, ${n} in deck. Take one out.`}
                      onClick={() => handleRemove(id)}
                      className={`relative flex min-h-9 w-full touch-manipulation items-center gap-1 rounded-lg border-2 px-1 text-left after:absolute after:-inset-x-0.5 after:-inset-y-1.5 md:min-h-10 md:after:-inset-y-1 md:gap-1.5 md:rounded-xl md:px-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] active:brightness-125 ${DOCTRINE_TONE[def.doctrine]}`}
                    >
                      <span
                        className={`${DISPLAY} rounded bg-[#0b0f14]/70 px-0.5 text-[11px] font-bold text-[#ffc145] md:px-1 md:text-xs`}
                      >
                        ⚡{def.cost}
                      </span>
                      <span
                        className={`${DISPLAY} min-w-0 flex-1 truncate text-xs font-bold text-[#e6edf0] md:text-sm`}
                      >
                        {def.name}
                      </span>
                      <span
                        className={`${DISPLAY} text-xs font-bold text-[#e6edf0]/80 md:text-sm`}
                      >
                        ×{n}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
