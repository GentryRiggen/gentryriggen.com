"use client";

import {
  type KeyboardEvent,
  type SyntheticEvent,
  useEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { DECK_RULES, cardDef } from "@/lib/hardpoint/battle/cards";
import type { DeckChoice } from "@/lib/hardpoint/deck/choices";
import {
  type DeckLine,
  deckGroups,
  deckStats,
} from "@/lib/hardpoint/deck/stats";
import CardFace from "../battle/CardFace";
import { SideFactionProvider } from "../battle/PaintContext";
import { NEON_VAR } from "../faction/factionStyle";
import { hpBody, hpDisplay } from "../fonts";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import { useFocusTrap } from "../menu/useFocusTrap";
import { useService } from "../service/ServiceContext";
import {
  DISPLAY,
  GHOST_BUTTON,
  HANGAR_BG,
  SAFE_BOTTOM,
  SAFE_SIDES,
} from "../styles";
import CostCurve from "./CostCurve";

interface DeckViewProps {
  deck: DeckChoice;
  /** Finds the button that opened it: focus goes back there. */
  returnTo: () => HTMLElement | null;
  onClose: () => void;
}

/** Keeps a tap or a key in here from reaching the screen behind. */
const stop = (event: SyntheticEvent) => event.stopPropagation();

interface StatProps {
  label: string;
  value: string | number;
  testId: string;
}

function Stat({ label, value, testId }: StatProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className={`text-xs leading-tight hp-big:text-sm ${MUTED}`}>
        {label}
      </dt>
      <dd
        data-testid={testId}
        className={`${DISPLAY} text-2xl leading-none font-bold text-white tabular-nums hp-big:text-3xl`}
      >
        {value}
      </dd>
    </div>
  );
}

interface CardGroupProps {
  title: string;
  lines: readonly DeckLine[];
  count: number;
}

/** A group's cards, each once with its copies under it. */
function CardGroup({ title, lines, count }: CardGroupProps) {
  const { tierOf } = useService();
  if (lines.length === 0) return null;
  return (
    <section className="flex flex-col gap-2 hp-big:gap-3">
      <h3
        className={`${DISPLAY} flex items-baseline gap-2 border-t border-white/15 pt-3 text-xl leading-none font-bold text-[#eef2f7] hp-big:text-2xl`}
      >
        {title}
        <span className={`text-base font-semibold ${MUTED}`}>{count}</span>
      </h3>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 hp-big:grid-cols-4 hp-big:gap-4 hp-wide:grid-cols-6">
        {lines.map(({ id, copies }) => (
          <li
            key={id}
            data-testid={`hp-deck-view-card-${id}`}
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
              aria-label={`${cardDef(id).name}, ${copies} in deck`}
            >
              ×{copies}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "See deck" (0.84.0): a deck you may bring, read-only, over the screen
 * that offered it. A few counts at the top (facts, never advice), then
 * its mechs and its orders, cheapest first. It changes nothing: the deck
 * you had picked stays picked. Drawn on the page itself (it opens over
 * sheets whose glass would otherwise hold it), so it brings the shell's
 * fonts along.
 */
export default function DeckView({ deck, returnTo, onClose }: DeckViewProps) {
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel, returnTo);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);
  const stats = deckStats(deck.cards);
  const { mechs, orders } = deckGroups(deck.cards);
  const handleKey = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key !== "Escape") return;
    // A screen behind (the matchup's beats) leaves a handled key alone.
    event.preventDefault();
    onClose();
  };
  return createPortal(
    <SideFactionProvider value={deck.faction}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hp-deck-view-title"
        tabIndex={-1}
        data-testid="hp-deck-view"
        data-faction={deck.faction}
        onKeyDown={handleKey}
        onClick={stop}
        onPointerDown={stop}
        className={`fixed inset-0 z-[80] flex justify-center overflow-y-auto outline-none ${hpDisplay.variable} ${hpBody.variable} ${NEON_VAR[deck.faction]} ${HANGAR_BG} pt-[calc(max(0.5rem,env(safe-area-inset-top))+3rem)] ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <TopExit label="Back" testId="hp-deck-view-back" onClick={onClose} />
        <div className="flex h-fit w-full max-w-md flex-col gap-4 pb-2 sm:max-w-2xl hp-big:max-w-4xl hp-big:gap-6 hp-wide:max-w-6xl">
          <header className="flex flex-col gap-1.5">
            <h2
              id="hp-deck-view-title"
              className={`${HEADING} text-[2rem] break-words hp-big:text-5xl`}
            >
              {deck.name}
            </h2>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm hp-big:text-base">
              <FactionName faction={deck.faction} isFull className="" />
              {deck.isStarter && <span className={MUTED}>· Starter</span>}
            </p>
            {deck.problem && (
              <p
                data-testid="hp-deck-view-problem"
                className="text-sm leading-snug text-[#ff8a80] hp-big:text-base"
              >
                {deck.problem}
              </p>
            )}
          </header>

          <div
            data-testid="hp-deck-view-stats"
            className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-white/15 pt-3"
          >
            <dl className="grid flex-1 grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
              <Stat
                label="Cards"
                value={
                  stats.size === DECK_RULES.size
                    ? stats.size
                    : `${stats.size}/${DECK_RULES.size}`
                }
                testId="hp-deck-view-size"
              />
              <Stat
                label="Mechs"
                value={stats.mechs}
                testId="hp-deck-view-mechs"
              />
              <Stat
                label="Orders"
                value={stats.orders}
                testId="hp-deck-view-orders"
              />
              <Stat
                label="Average cost"
                value={stats.averageCost.toFixed(1)}
                testId="hp-deck-view-average"
              />
              <Stat
                label="Special"
                value={stats.special}
                testId="hp-deck-view-special"
              />
              <Stat
                label="Combo"
                value={stats.combo}
                testId="hp-deck-view-combo"
              />
            </dl>
            <div className="flex flex-col gap-1">
              <span className={`text-xs leading-tight hp-big:text-sm ${MUTED}`}>
                Cost to play
              </span>
              <CostCurve cards={deck.cards} testId="hp-deck-view-curve" />
            </div>
          </div>

          <CardGroup title="Mechs" lines={mechs} count={stats.mechs} />
          <CardGroup title="Orders" lines={orders} count={stats.orders} />

          <button
            type="button"
            data-testid="hp-deck-view-done"
            onClick={onClose}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 shrink-0 text-xl`}
          >
            Back
          </button>
        </div>
      </div>
    </SideFactionProvider>,
    document.body
  );
}
