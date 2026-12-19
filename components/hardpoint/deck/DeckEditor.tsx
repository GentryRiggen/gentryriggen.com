"use client";

import { useState } from "react";
import {
  DECK_RULES,
  cardDef,
  isInPool,
  poolOf,
} from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { coverOf, withCover } from "@/lib/hardpoint/deck/cover";
import {
  CURVE_COSTS,
  canAdd,
  copiesIn,
  copiesOf,
  deckProblems,
  isNeutral,
  manaCurve,
  pluralName,
  sortedCards,
} from "@/lib/hardpoint/deck/rules";
import {
  DECK_NAME_MAX,
  type DeckSlot,
  cleanDeckName,
} from "@/lib/hardpoint/save";
import { type ArsenalId, isArsenalId } from "@/lib/hardpoint/tree/catalog";
import { type Trees, ownedArsenal } from "@/lib/hardpoint/tree/tree";
import CoverPicker from "./CoverPicker";
import DeckCover from "./DeckCover";
import LockIcon from "./LockIcon";
import PencilIcon from "./PencilIcon";
import ConfirmDialog from "../menu/ConfirmDialog";
import FactionEmblem from "../faction/FactionEmblem";
import {
  NEON_FILL,
  NEON_TEXT,
  SIDE_NEON,
  factionStyle,
} from "../faction/factionStyle";
import ScreenHeader from "../menu/ScreenHeader";
import BuySpecial from "../tree/BuySpecial";
import ScrapIcon from "../tree/ScrapIcon";
import ServiceMark from "../service/ServiceMark";
import { useService } from "../service/ServiceContext";
import PoolCard from "./PoolCard";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface DeckEditorProps {
  deck: DeckSlot;
  /**
   * The factions whose decks may be built (0.15.0); the others show a
   * lock. A deck of a locked faction opens on the first of these.
   */
  factions?: readonly FactionId[];
  /** Your Scrap: a special card can be bought right here (0.61.0). */
  scrap: number;
  /** What each faction owns: its special cards may go in. */
  trees: Trees;
  onBuy: (faction: FactionId, id: ArsenalId) => void;
  /** The name it gets back if the typed one is blank. */
  fallbackName: string;
  /** `isUsed`: make it the deck you play with too ("Save and use"). */
  onSave: (deck: DeckSlot, isUsed: boolean) => void;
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

/** A faction's own cards, then the Neutral ones, each cheapest first. */
function splitPool(faction: FactionId): { own: CardId[]; neutral: CardId[] } {
  const pool = sortedCards(poolOf(faction));
  return {
    own: pool.filter((id) => !isNeutral(id)),
    neutral: pool.filter(isNeutral),
  };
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
      className="flex items-end gap-1.5"
    >
      {curve.map((count, i) => (
        <span key={i} className="flex w-4 flex-col items-center gap-0.5">
          <span className="flex h-[24px] w-full items-end border-b border-white/25">
            <span
              className={`block w-full ${NEON_FILL} ${BAR[Math.min(count, BAR.length - 1)]}`}
            />
          </span>
          <span
            className={`${DISPLAY} text-[13px] leading-none font-semibold text-[#a9b4c2]`}
          >
            {CURVE_COSTS[i]}
            {i === CURVE_COSTS.length - 1 ? "+" : ""}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Why one more `id` can't go in, in plain words. */
function refusalOf(cards: readonly CardId[], id: CardId): string {
  return copiesOf(cards, id) >= DECK_RULES.maxCopies
    ? `${DECK_RULES.maxCopies} ${pluralName(id)} is the most a deck can have.`
    : "The deck is full. Take a card out first.";
}

/** Four across; five on an iPad on its side (0.21.1). */
const POOL_GRID = "grid grid-cols-4 gap-2 md:gap-3 hp-wide:grid-cols-5";

/**
 * Builds one deck: a faction picker (the deck is that faction's cards plus
 * Neutral ones; switching drops the other faction's cards, asking first
 * when there are any (0.23.2), and Cancel brings them back), the count with
 * the rules beside it, the leader and trait, the pool as big cards (the
 * faction's own, then Neutral apart; tap to add), the deck as a list (tap
 * to take one out), and what is still missing in plain words. A special
 * card you don't own is in the pool with its price, and is bought right
 * there (0.61.0). Saving waits until the deck is legal; "Save and use" also
 * makes it the deck you play with. No glow or pulse tells the player what
 * to add.
 */
export default function DeckEditor({
  deck,
  factions = FACTION_IDS,
  scrap,
  trees,
  onBuy,
  fallbackName,
  onSave,
  onCancel,
}: DeckEditorProps) {
  const { tierOf } = useService();
  const [name, setName] = useState(deck.name);
  const startFaction = factions.includes(deck.faction)
    ? deck.faction
    : (factions[0] ?? deck.faction);
  const [faction, setFaction] = useState<FactionId>(startFaction);
  /** A switch that would take cards out, waiting for a yes. */
  const [pending, setPending] = useState<FactionId | null>(null);
  // A deck moved off a locked faction keeps only what its new one allows.
  const [cards, setCards] = useState<CardId[]>(() =>
    startFaction === deck.faction
      ? [...deck.cards]
      : deck.cards.filter((id) => isInPool(id, startFaction))
  );
  /** The special card tapped to buy. */
  const [buying, setBuying] = useState<ArsenalId | null>(null);
  /** Why the last card tapped couldn't go in. */
  const [refusal, setRefusal] = useState<string | null>(null);
  /** The cover picked (0.82.0); null shows the default. */
  const [cover, setCover] = useState<CardId | null>(deck.cover ?? null);
  // The deck's own cover changed under the editor (another tab, or the
  // account's save taken): show that one.
  const [coverWas, setCoverWas] = useState(deck.cover ?? null);
  if ((deck.cover ?? null) !== coverWas) {
    setCoverWas(deck.cover ?? null);
    setCover(deck.cover ?? null);
  }
  const [isPickingCover, setIsPickingCover] = useState(false);
  const owned = ownedArsenal(trees[faction]);
  const problems = deckProblems(cards, faction, owned);
  const isValid = problems.length === 0;
  const counts = copiesIn(cards);
  const listed = [...new Set(sortedCards(cards))];
  const pool = splitPool(faction);
  const info = FACTIONS[faction];
  const leader = leaderOf(faction);
  const tone = factionStyle(faction);
  const shownCover = coverOf(cards, cover);

  const switchTo = (next: FactionId) => {
    setPending(null);
    setRefusal(null);
    setFaction(next);
    setCards(cards.filter((id) => isInPool(id, next)));
  };

  const handleFaction = (next: FactionId) => {
    if (next === faction || !factions.includes(next)) return;
    if (cards.some((id) => !isInPool(id, next))) setPending(next);
    else switchTo(next);
  };

  const dropped = pending
    ? cards.filter((id) => !isInPool(id, pending)).length
    : 0;

  const handleAdd = (id: CardId) => {
    const isAddable = canAdd(cards, id, faction, owned);
    setRefusal(isAddable ? null : refusalOf(cards, id));
    if (isAddable) setCards([...cards, id]);
  };

  const handleRemove = (id: CardId) => {
    const at = cards.lastIndexOf(id);
    setRefusal(null);
    if (at >= 0) setCards([...cards.slice(0, at), ...cards.slice(at + 1)]);
  };

  const handleSave = (isUsed: boolean) => {
    if (!isValid) return;
    onSave(
      withCover(
        { ...deck, name: cleanDeckName(name, fallbackName), faction, cards },
        cover
      ),
      isUsed
    );
  };

  return (
    <main
      data-testid="hp-deck-editor"
      data-faction={faction}
      className={`flex h-full w-full justify-center bg-[#070b11]/70 backdrop-blur-md ${SIDE_NEON[faction]} ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-2 sm:max-w-2xl md:max-w-4xl hp-wide:max-w-6xl">
        <ScreenHeader title="" backLabel="Cancel" onBack={onCancel}>
          <button
            type="button"
            data-testid="hp-deck-save"
            disabled={!isValid}
            aria-describedby="hp-deck-state"
            onClick={() => handleSave(false)}
            className={`${GHOST_BUTTON} ${DISPLAY} mr-1 min-h-11 shrink-0 px-4 text-xl leading-none disabled:border-white/15 disabled:text-[#a9b4c2]`}
          >
            Save
          </button>
          <button
            type="button"
            data-testid="hp-deck-save-use"
            disabled={!isValid}
            aria-describedby="hp-deck-state"
            onClick={() => handleSave(true)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-11 shrink-0 px-4 text-xl leading-none font-semibold disabled:bg-white/10 disabled:text-[#a9b4c2]`}
          >
            Save and use
          </button>
        </ScreenHeader>
        {/* The cover and the name (0.82.0), each under its own small
            caption: a tap on the cover opens its picker, and anywhere on
            the name field types over the whole name. */}
        <div className="flex items-end gap-3">
          <button
            type="button"
            data-testid="hp-deck-cover"
            disabled={cards.length === 0}
            aria-label={
              shownCover
                ? `Cover: ${cardDef(shownCover).name}. Change.`
                : "Cover: add cards first."
            }
            onClick={() => setIsPickingCover(true)}
            className={`flex min-h-11 min-w-11 shrink-0 touch-manipulation flex-col items-center gap-0.5 rounded-[4px] active:opacity-80 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
          >
            <span className="text-xs leading-none font-medium text-[#a9b4c2]">
              Cover
            </span>
            <DeckCover
              card={shownCover}
              faction={faction}
              className={`h-11 w-9 overflow-hidden rounded-[3px] border ${tone.border}`}
            />
          </button>
          <label
            htmlFor="hp-deck-name"
            className="flex min-w-0 flex-1 cursor-text flex-col gap-0.5"
          >
            <span className="text-xs leading-none font-medium text-[#a9b4c2]">
              Name
            </span>
            <span className="flex min-h-11 items-center gap-2 border-b border-white/25 focus-within:border-white">
              <input
                id="hp-deck-name"
                data-testid="hp-deck-name"
                value={name}
                maxLength={DECK_NAME_MAX}
                autoComplete="off"
                spellCheck={false}
                placeholder={fallbackName}
                onChange={(event) => setName(event.target.value)}
                onFocus={(event) => event.currentTarget.select()}
                className={`${DISPLAY} min-h-11 w-full min-w-0 rounded-none bg-transparent text-3xl leading-none font-bold text-white placeholder:text-[#a9b4c2] focus-visible:outline-none`}
              />
              <PencilIcon className="size-5 text-[#a9b4c2]" />
            </span>
          </label>
          <span
            data-testid="hp-deck-scrap"
            data-scrap={scrap}
            className={`${DISPLAY} flex shrink-0 items-center gap-1.5 text-2xl leading-none font-bold text-white tabular-nums`}
          >
            <ScrapIcon className="size-5" />
            {scrap}{" "}
            <span className="text-base font-semibold text-[#a9b4c2]">
              Scrap
            </span>
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Faction"
          data-testid="hp-deck-factions"
          className="grid grid-cols-4 gap-1"
        >
          {FACTION_IDS.map((f) => {
            const isPicked = f === faction;
            const isOpen = factions.includes(f);
            const style = factionStyle(f);
            return (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={isPicked}
                aria-label={`${FACTIONS[f].name}${isOpen ? "" : ", locked"}`}
                aria-disabled={!isOpen}
                data-testid={`hp-faction-pick-${f}`}
                onClick={() => handleFaction(f)}
                className={`${DISPLAY} flex min-h-12 min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-[4px] border px-0.5 text-[15px] leading-tight font-semibold whitespace-nowrap sm:flex-row sm:gap-2 sm:text-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isPicked
                    ? `bg-[#0b1118] ${style.frame} text-white`
                    : "border-white/15 bg-[#0b1118] text-[#a9b4c2]"
                }`}
              >
                {isOpen ? (
                  <FactionEmblem
                    faction={f}
                    className={`size-4 ${isPicked ? "" : "opacity-60"}`}
                  />
                ) : (
                  <LockIcon className="size-4 opacity-60" />
                )}
                <span className="max-w-full overflow-hidden">
                  {FACTIONS[f].short}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <span
            data-testid="hp-deck-count"
            className={`${DISPLAY} shrink-0 text-[44px] leading-[0.85] font-bold ${
              cards.length === DECK_RULES.size ? NEON_TEXT : "text-white"
            }`}
          >
            {cards.length}
            <span className="text-[0.5em] font-semibold text-[#a9b4c2]">
              /{DECK_RULES.size}
            </span>
          </span>
          {/* On a phone the rules take the row under the count. */}
          <p
            data-testid="hp-deck-rules"
            className="order-last basis-full text-sm leading-snug text-[#c3cad4] md:order-none md:flex-1 md:basis-0 md:text-base"
          >
            {DECK_RULES.size} cards · up to {DECK_RULES.maxCopies} of each ·{" "}
            {info.short} and Neutral
          </p>
          <span className="ml-auto">
            <Curve cards={cards} />
          </span>
        </div>
        <ul
          id="hp-deck-state"
          data-testid="hp-deck-problems"
          aria-live="polite"
          className="min-h-5 text-sm leading-snug text-[#ff8a80] md:text-base"
        >
          {refusal ? (
            <li>{refusal}</li>
          ) : isValid ? (
            <li className="text-white">
              Ready to battle. To swap a card, take one out first.
            </li>
          ) : (
            problems.map((p) => <li key={p}>{p}</li>)
          )}
        </ul>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2 md:grid md:grid-cols-[minmax(0,1fr)_17rem] md:items-start md:gap-4 hp-wide:grid-cols-[minmax(0,1fr)_20rem] hp-wide:gap-6">
          <section
            aria-label="Cards"
            className="isolate flex flex-col gap-2 md:col-start-1 md:row-start-1"
          >
            <p
              data-testid="hp-deck-leader"
              className="text-sm leading-snug text-[#a9b4c2]"
            >
              <span className="font-semibold text-white">{leader.name}</span>{" "}
              leads the {info.name}: {info.identity.toLowerCase()}.{" "}
              <span className={`font-semibold ${tone.text}`}>
                {info.traitName}:
              </span>{" "}
              {info.traitRule}
            </p>
            <h2
              className={`${DISPLAY} mt-1 flex items-center gap-2 text-2xl leading-none font-bold text-white`}
            >
              <FactionEmblem faction={faction} className="size-5" />
              {info.name} cards
            </h2>
            <ul data-testid="hp-pool" className={POOL_GRID}>
              {pool.own.map((id) => (
                <PoolCard
                  key={id}
                  id={id}
                  cards={cards}
                  isAddable={canAdd(cards, id, faction, owned)}
                  isOwned={!isArsenalId(id) || owned.includes(id)}
                  scrap={scrap}
                  onAdd={handleAdd}
                  onBuy={setBuying}
                />
              ))}
            </ul>
            <h2
              className={`${DISPLAY} mt-3 flex items-center gap-2 border-t border-white/15 pt-4 text-2xl leading-none font-bold text-white`}
            >
              <FactionEmblem faction="neutral" className="size-5" />
              Neutral cards
            </h2>
            <ul data-testid="hp-pool-neutral" className={POOL_GRID}>
              {pool.neutral.map((id) => (
                <PoolCard
                  key={id}
                  id={id}
                  cards={cards}
                  isAddable={canAdd(cards, id, faction, owned)}
                  isOwned={!isArsenalId(id) || owned.includes(id)}
                  scrap={scrap}
                  onAdd={handleAdd}
                  onBuy={setBuying}
                />
              ))}
            </ul>
          </section>
          {/* On a phone the deck sits above the pool as a strip that stays
              in view while you scroll the cards; on an iPad it's a column. */}
          <section
            aria-labelledby="hp-deck-list-title"
            data-testid="hp-deck-strip"
            className="sticky top-0 z-10 order-first flex flex-col gap-1 border-b border-white/15 bg-[#0a1017]/80 backdrop-blur-md pt-1.5 pb-2 md:static md:pt-1 md:order-none md:col-start-2 md:row-start-1 md:gap-1.5 md:border-0 md:pb-0"
          >
            <div className="relative z-[1] flex items-center justify-between gap-2">
              <h2
                id="hp-deck-list-title"
                className={`${DISPLAY} text-lg leading-none font-semibold text-white md:text-2xl`}
              >
                Your deck{" "}
                <span className="text-[0.8em] text-[#a9b4c2]">
                  Tap to take out
                </span>
              </h2>
              {cards.length > 0 && (
                <button
                  type="button"
                  data-testid="hp-deck-clear"
                  onClick={() => {
                    setRefusal(null);
                    setCards([]);
                  }}
                  className={`${DISPLAY} relative min-h-8 touch-manipulation rounded-[4px] px-2 text-lg leading-none font-semibold text-[#a9b4c2] after:absolute after:inset-x-0 after:-inset-y-1.5 md:min-h-9 md:after:-inset-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`}
                >
                  Clear
                </button>
              )}
            </div>
            {listed.length === 0 && (
              <p className="text-sm text-[#a9b4c2]">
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
                      className={`relative flex min-h-9 w-full touch-manipulation items-center gap-1.5 rounded-[4px] border border-white/15 bg-[#0a1017]/75 px-2 text-left after:absolute after:-inset-x-0.5 after:-inset-y-1.5 md:min-h-10 md:after:-inset-y-1 md:gap-2.5 md:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:bg-white/10`}
                    >
                      <span
                        className={`${DISPLAY} text-lg leading-none font-bold md:text-2xl ${factionStyle(def.faction).text}`}
                      >
                        {def.cost}
                      </span>
                      <span
                        className={`${DISPLAY} min-w-0 flex-1 truncate text-base leading-tight font-semibold text-white md:text-xl`}
                      >
                        {def.name}
                      </span>
                      <ServiceMark
                        tier={tierOf(id)}
                        className="size-3.5 text-[#eef2f7] md:size-4"
                      />
                      <span
                        className={`${DISPLAY} text-base leading-none font-semibold text-[#a9b4c2] md:text-xl`}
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
      {buying && (
        <BuySpecial
          card={buying}
          scrap={scrap}
          onBuy={() => {
            onBuy(faction, buying);
            setBuying(null);
            setRefusal(null);
          }}
          onCancel={() => setBuying(null)}
        />
      )}
      {isPickingCover && (
        <CoverPicker
          cards={listed}
          faction={faction}
          current={shownCover}
          onPick={(id) => {
            setCover(id);
            setIsPickingCover(false);
          }}
          onClose={() => setIsPickingCover(false)}
        />
      )}
      {pending && (
        <ConfirmDialog
          title={`Switch to ${FACTIONS[pending].short}?`}
          body={`${dropped} ${info.short} ${dropped === 1 ? "card" : "cards"} will be taken out.`}
          confirmLabel="Switch"
          cancelLabel={`Keep ${info.short}`}
          onConfirm={() => switchTo(pending)}
          onCancel={() => setPending(null)}
        />
      )}
    </main>
  );
}
