"use client";

import { useState } from "react";
import {
  DECK_RULES,
  cardDef,
  costOf,
  isArsenal,
  isInPool,
  poolOf,
} from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import type { ClearanceBy } from "@/lib/hardpoint/deck/choices";
import {
  CURVE_COSTS,
  canAdd,
  copiesIn,
  copiesOf,
  deckProblems,
  isNeutral,
  manaCurve,
  sortedCards,
} from "@/lib/hardpoint/deck/rules";
import { capsAt, tierCounts, tierOf } from "@/lib/hardpoint/deck/tiers";
import {
  DECK_NAME_MAX,
  type DeckSlot,
  cleanDeckName,
} from "@/lib/hardpoint/save";
import CardFace from "../battle/CardFace";
import FactionBadge from "../faction/FactionBadge";
import LockIcon from "./LockIcon";
import ConfirmDialog from "../menu/ConfirmDialog";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import ScreenHeader from "../menu/ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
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
  /**
   * Each faction's fielded Clearance (0.19.0): how many tier 2 and tier 3
   * cards its decks may carry.
   */
  clearance: ClearanceBy;
  /**
   * Each faction's unique cards bought in its tree (0.22.0): only these
   * of the Arsenal may go in. None when left out.
   */
  arsenal?: Readonly<Partial<Record<FactionId, readonly CardId[]>>>;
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

interface CapsProps {
  cards: readonly CardId[];
  clearance: number;
}

/**
 * The faction's Clearance and its heavy-card caps, as counts against
 * limits ("Tier 2 3/4"): red only when the deck is over.
 */
function Caps({ cards, clearance }: CapsProps) {
  const caps = capsAt(clearance);
  const has = tierCounts(cards);
  const rows = [
    { tier: 2, has: has.tier2, cap: caps.tier2 },
    { tier: 3, has: has.tier3, cap: caps.tier3 },
  ];
  return (
    <p
      data-testid="hp-deck-caps"
      data-clearance={clearance}
      aria-label={`Clearance ${clearance}: ${rows.map((r) => `tier ${r.tier}, ${r.has} of ${r.cap}`).join("; ")}`}
      className="flex items-center gap-3 px-1 text-sm leading-none"
    >
      <span
        className={`${DISPLAY} rounded-md border border-[#7dd3fc]/50 px-1.5 py-1 text-xs font-black tracking-wide text-[#7dd3fc]`}
      >
        Clearance {clearance}
      </span>
      {rows.map((r) => (
        <span
          key={r.tier}
          data-testid={`hp-deck-cap-${r.tier}`}
          data-over={r.has > r.cap}
          className={`${DISPLAY} font-bold ${
            r.has > r.cap ? "text-[#fca5a5]" : "text-[#e6edf0]/75"
          }`}
        >
          Tier {r.tier}{" "}
          <span className="tabular-nums">
            {r.has}/{r.cap}
          </span>
        </span>
      ))}
    </p>
  );
}

interface PoolCardProps {
  id: CardId;
  cards: readonly CardId[];
  faction: FactionId;
  clearance: number;
  /** The faction's unique cards you own. */
  owned: readonly CardId[];
  onAdd: (id: CardId) => void;
}

/**
 * One card of the pool: its big face, its copy count, its tier when it is
 * a heavy card (tier 1 is unmarked filler), and its rule. A unique card
 * not yet bought shows locked, with where to get it.
 */
function PoolCard({
  id,
  cards,
  faction,
  clearance,
  owned,
  onAdd,
}: PoolCardProps) {
  const def = cardDef(id);
  const n = copiesOf(cards, id);
  const tier = tierOf(id);
  const isLocked = isArsenal(id) && !owned.includes(id);
  const isAddable = canAdd(cards, id, faction, clearance, owned);
  return (
    <li>
      <button
        type="button"
        data-testid={`hp-pool-${id}`}
        aria-label={`${def.name}, costs ${costOf(id)}${tier > 1 ? `, tier ${tier}` : ""}${isLocked ? ", not in your Arsenal yet" : `, ${n} of ${DECK_RULES.maxCopies} in deck`}${isAddable ? ". Add one." : ""}`}
        aria-disabled={!isAddable}
        onClick={() => onAdd(id)}
        className={`flex w-full touch-manipulation flex-col gap-1 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
          isAddable ? "active:scale-[.97]" : ""
        }`}
      >
        <span
          className={`relative block aspect-[3/4] w-full transition-opacity ${
            isAddable ? "" : "opacity-45"
          }`}
        >
          {/* Hand-sized type on a phone, the big face on an iPad. */}
          <span className="absolute inset-0 sm:hidden">
            <CardFace unit={id} size="hand" owner={null} />
          </span>
          <span className="absolute inset-0 hidden sm:block">
            <CardFace unit={id} size="large" owner={null} />
          </span>
          {isLocked && (
            <span className="absolute inset-0 z-30 flex items-center justify-center rounded-lg bg-[#0b0f14]/55">
              <span className="flex size-8 items-center justify-center rounded-full border border-[#e6edf0]/40 bg-[#0b0f14]/85 text-[#e6edf0]">
                <LockIcon className="size-4" />
              </span>
            </span>
          )}
        </span>
        <span className="flex items-center justify-center gap-1">
          <span
            data-testid={`hp-pool-count-${id}`}
            data-locked={isLocked}
            className={`${DISPLAY} rounded-md px-2 text-sm leading-snug font-black ${
              n > 0
                ? "bg-[#ffc145] text-[#1a1203]"
                : "bg-[#334155] text-[#e6edf0]"
            }`}
          >
            {isLocked ? "Tree" : `${n}/${DECK_RULES.maxCopies}`}
          </span>
          {tier > 1 && (
            <span
              data-testid={`hp-pool-tier-${id}`}
              className={`${DISPLAY} rounded-md border border-[#7dd3fc]/50 px-1 text-[11px] leading-snug font-bold text-[#7dd3fc]`}
            >
              T{tier}
            </span>
          )}
        </span>
        <span className="line-clamp-4 text-[10px] leading-snug text-[#e6edf0]/75 sm:text-[11px]">
          {isLocked
            ? `Arsenal: buy it in the faction tree. ${def.rule}`
            : def.rule}
        </span>
      </button>
    </li>
  );
}

/** Four across; five on an iPad on its side (0.21.1). */
const POOL_GRID = "grid grid-cols-4 gap-2 md:gap-3 hp-wide:grid-cols-5";

/**
 * Builds one deck: a faction picker (the deck is that faction's cards plus
 * Neutral ones; switching drops the other faction's cards, asking first
 * when there are any (0.23.2), and Cancel brings them back), the leader and trait, the pool as big cards (the faction's
 * own, then Neutral apart; tap to add, with a copy count on each), the
 * deck as a list (tap to take one out), its count and curve, and what
 * still breaks the rules in plain words. Save waits until the deck is
 * legal. No glow or pulse tells the player what to add: the counts and
 * the problems are plain text.
 */
export default function DeckEditor({
  deck,
  factions = FACTION_IDS,
  clearance,
  arsenal = {},
  fallbackName,
  onSave,
  onCancel,
}: DeckEditorProps) {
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
  const fielded = clearance[faction];
  const owned = arsenal[faction] ?? [];
  const problems = deckProblems(cards, faction, fielded, owned);
  const isValid = problems.length === 0;
  const counts = copiesIn(cards);
  const listed = [...new Set(sortedCards(cards))];
  const pool = splitPool(faction);
  const info = FACTIONS[faction];
  const leader = leaderOf(faction);
  const tone = factionStyle(faction);

  const switchTo = (next: FactionId) => {
    setPending(null);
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
    if (canAdd(cards, id, faction, fielded, owned)) setCards([...cards, id]);
  };

  const handleRemove = (id: CardId) => {
    const at = cards.lastIndexOf(id);
    if (at >= 0) setCards([...cards.slice(0, at), ...cards.slice(at + 1)]);
  };

  const handleSave = () => {
    if (!isValid) return;
    onSave({
      ...deck,
      name: cleanDeckName(name, fallbackName),
      faction,
      cards,
    });
  };

  return (
    <main
      data-testid="hp-deck-editor"
      data-faction={faction}
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-2 sm:max-w-2xl md:max-w-4xl hp-wide:max-w-6xl">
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
                className={`${DISPLAY} flex min-h-12 min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-0.5 text-[10px] leading-tight font-bold tracking-tight whitespace-nowrap uppercase min-[400px]:text-[11px] sm:flex-row sm:gap-1.5 sm:text-sm sm:tracking-wide focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                  isPicked
                    ? `${style.chip} ${style.header}`
                    : "border-[#334155] bg-[#1a232d]/70 text-[#e6edf0]/55"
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
          <span className="flex min-w-0 flex-1 items-center">
            <FactionBadge faction={faction} isFull className="min-w-0" />
          </span>
          <Curve cards={cards} />
        </div>
        <Caps cards={cards} clearance={fielded} />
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

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-2 md:grid md:grid-cols-[minmax(0,1fr)_17rem] md:items-start md:gap-4 hp-wide:grid-cols-[minmax(0,1fr)_20rem] hp-wide:gap-6">
          <section
            aria-label="Cards"
            className="isolate flex flex-col gap-2 md:col-start-1 md:row-start-1"
          >
            <p
              data-testid="hp-deck-leader"
              className={`rounded-xl border px-3 py-2 text-sm leading-snug text-[#e6edf0]/85 ${tone.border} ${tone.header}`}
            >
              <span className={`${DISPLAY} font-bold ${tone.text}`}>
                {leader.name}
              </span>{" "}
              leads the {info.name}: {info.identity.toLowerCase()}.{" "}
              <span className={`${DISPLAY} font-bold ${tone.text}`}>
                {info.traitName}:
              </span>{" "}
              {info.traitRule}
            </p>
            <h2
              className={`${DISPLAY} flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase md:text-sm ${tone.text}`}
            >
              <FactionEmblem faction={faction} />
              {info.name} cards
            </h2>
            <ul data-testid="hp-pool" className={POOL_GRID}>
              {pool.own.map((id) => (
                <PoolCard
                  key={id}
                  id={id}
                  cards={cards}
                  faction={faction}
                  clearance={fielded}
                  owned={owned}
                  onAdd={handleAdd}
                />
              ))}
            </ul>
            <h2
              className={`${DISPLAY} mt-2 flex items-center gap-1.5 border-t border-[#334155] pt-3 text-xs font-bold tracking-wide text-[#cbd5e1] uppercase md:text-sm`}
            >
              <FactionEmblem faction="neutral" />
              Neutral cards · any faction
            </h2>
            <ul data-testid="hp-pool-neutral" className={POOL_GRID}>
              {pool.neutral.map((id) => (
                <PoolCard
                  key={id}
                  id={id}
                  cards={cards}
                  faction={faction}
                  clearance={fielded}
                  owned={owned}
                  onAdd={handleAdd}
                />
              ))}
            </ul>
          </section>
          {/* On a phone the deck sits above the pool as a strip that stays
              in view while you scroll the cards; on an iPad it's a column. */}
          <section
            aria-labelledby="hp-deck-list-title"
            data-testid="hp-deck-strip"
            className="sticky top-0 z-10 order-first flex flex-col gap-1 rounded-b-xl border-b-2 border-[#334155] bg-[#111820] pt-1.5 pb-2 md:static md:pt-1 md:order-none md:col-start-2 md:row-start-1 md:gap-1.5 md:rounded-none md:border-0 md:bg-transparent md:pb-0"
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
                      className={`relative flex min-h-9 w-full touch-manipulation items-center gap-1 rounded-lg border-2 px-1 text-left after:absolute after:-inset-x-0.5 after:-inset-y-1.5 md:min-h-10 md:after:-inset-y-1 md:gap-1.5 md:rounded-xl md:px-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] active:brightness-125 ${factionStyle(def.faction).chip}`}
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
