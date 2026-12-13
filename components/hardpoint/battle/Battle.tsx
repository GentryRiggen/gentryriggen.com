"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { chooseAction } from "@/lib/hardpoint/battle/ai";
import { UNITS, statsOf, unitsCosting } from "@/lib/hardpoint/battle/cards";
import { apply, isLegal, legalActions } from "@/lib/hardpoint/battle/engine";
import type {
  Action,
  BattleEvent,
  BattleState,
  Side,
  SlotIndex,
} from "@/lib/hardpoint/battle/types";
import { isHidden, otherSide, publicView } from "@/lib/hardpoint/battle/view";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { cardName } from "./cardName";
import EndOverlay from "./EndOverlay";
import { type Banner, FX_MS, type Fx, type FxLine } from "./fx";
import Hand from "./Hand";
import PowerPips from "./PowerPips";
import Slot from "./Slot";
import {
  type PlaceKey,
  type Selection,
  isTurnDone,
  placeKey,
  targetsFor,
} from "./targeting";
import WalkerBar from "./WalkerBar";

interface BattleProps {
  /** Where to start: a new battle, or one restored from the save. */
  initial: BattleState;
  /** The commander's name, for the Walker bar and the result. */
  enemyName: string;
  /** Play the enemy's turns at speed (a setting). */
  isQuickEnemy?: boolean;
  /** The result's button: on to the reward, or to the run summary. */
  doneLabel: string;
  onDone: (state: BattleState) => void;
  /** Reports every new state (the save and the test hooks). */
  onState?: (state: BattleState) => void;
}

/** Milliseconds between the AI's moves, and before its first. */
const AI_STEP_MS = 450;
const AI_FIRST_MS = 750;
const AI_FAST_MS = 60;
/** The quick-enemy setting: same effects, shorter waits. */
const QUICK_PACE = 0.4;
/** Let the last blow land before the result covers the board. */
const END_DELAY_MS = 1100;

const FRONT: readonly SlotIndex[] = [0, 1, 2];
const BACK: readonly SlotIndex[] = [3, 4, 5];

function infoLine(
  state: BattleState,
  selection: Selection,
  hasTargets: boolean
): string {
  const player = state.sides.player;
  if (state.winner) return "";
  if (state.active === "enemy") return "Enemy turn. Tap to speed it up.";
  if (selection?.kind === "card") {
    const card = player.hand.find((c) => c.uid === selection.uid);
    if (!card) return "";
    const def = UNITS[card.unit];
    const stats = statsOf(card);
    const short =
      def.cost > player.power
        ? ` Needs ⚡${def.cost}.`
        : " Tap a glowing slot.";
    return `${cardName(card)} ⚡${def.cost} (${stats.atk} attack, ${stats.hull} hull). ${def.rule}${short}`;
  }
  if (selection?.kind === "gun") {
    return "Walker gun: 1 damage to a revealed enemy mech, once a turn.";
  }
  if (selection?.kind === "mech") {
    const mech = player.board[selection.slot];
    if (!mech) return "";
    const name = cardName(mech);
    return hasTargets
      ? `${name} (${mech.atk} attack, ${mech.hull} hull): pick a glowing target.`
      : `${name}: nothing in reach.`;
  }
  if (selection?.kind === "inspect") {
    const seen = publicView(state, "player").sides[selection.side].board[
      selection.slot
    ];
    if (!seen) return "";
    if (isHidden(seen)) {
      const isUpgraded = seen.guns + seen.plating > 0;
      const names = unitsCosting(seen.cost)
        .filter((u) => !isUpgraded || UNITS[u].pattern)
        .map((u) => UNITS[u].name);
      const ups = isUpgraded ? " Upgraded." : "";
      return `Cloaked ⚡${seen.cost}: could be ${names.join(" or ")}.${ups}`;
    }
    const def = UNITS[seen.unit];
    const status =
      selection.side === "enemy"
        ? ""
        : seen.deployedThisTurn
          ? " Just deployed: fires next turn."
          : seen.hasAttacked
            ? " Already fired this turn."
            : "";
    return `${cardName(seen)} (${seen.atk} attack, ${seen.hull} hull). ${def.rule}${status}`;
  }
  if (isTurnDone(state)) return "Nothing left to do. End your turn.";
  const canGun = legalActions(state).some((a) => a.type === "gun");
  return canGun
    ? "Deploy a card, fire a glowing mech, or tap your Walker for its gun."
    : "Tap a card to deploy it, or a glowing mech to fire.";
}

/** One battle against the computer: the board, the hand and the AI's turn. */
export default function Battle({
  initial,
  enemyName,
  isQuickEnemy = false,
  doneLabel,
  onDone,
  onState,
}: BattleProps) {
  const [battle, setBattle] = useState<BattleState>(initial);
  const [selection, setSelection] = useState<Selection>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [lines, setLines] = useState<FxLine[]>([]);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  /** The round whose enemy turn the player asked to fast-forward. */
  const [fastRound, setFastRound] = useState<number | null>(null);
  const [showEnd, setShowEnd] = useState(false);

  const battleRef = useRef(battle);
  const frameRef = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<PlaceKey, HTMLElement>());
  const nextId = useRef(1);
  /** Pending effect timers (clearing fx, lines and banners). */
  const timers = useRef(new Set<number>());
  const isReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    battleRef.current = battle;
    onState?.(battle);
  }, [battle, onState]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    []
  );

  useVisibilityPause({
    onHidden: () => {
      setIsPaused(true);
      // Effects are moment-to-moment: drop them rather than let them pile
      // up or fire against a hidden page.
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current.clear();
      setFx([]);
      setLines([]);
      setBanner(null);
    },
    onVisible: () => setIsPaused(false),
  });

  const placeRef = useCallback(
    (key: PlaceKey) => (el: HTMLElement | null) => {
      if (el) places.current.set(key, el);
      else places.current.delete(key);
    },
    []
  );

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  const centre = useCallback((key: PlaceKey) => {
    const el = places.current.get(key);
    const frame = frameRef.current;
    if (!el || !frame) return null;
    const r = el.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    return {
      x: r.left - f.left + r.width / 2,
      y: r.top - f.top + r.height / 2,
    };
  }, []);

  /** Turns engine events into effects: lines, shakes, numbers, flips. */
  const playEvents = useCallback(
    (events: BattleEvent[], isQuick: boolean) => {
      const added: Fx[] = [];
      const addedLines: FxLine[] = [];
      let text: Banner | null = null;
      const id = () => nextId.current++;
      const line = (
        from: PlaceKey,
        to: PlaceKey,
        isEnemy: boolean
      ): FxLine | null => {
        const a = centre(from);
        const b = centre(to);
        return a && b
          ? { id: id(), x1: a.x, y1: a.y, x2: b.x, y2: b.y, isEnemy }
          : null;
      };
      for (const e of events) {
        switch (e.type) {
          case "attack": {
            const from = placeKey(e.side, e.from);
            const foe = otherSide(e.side);
            const to =
              e.target.kind === "walker"
                ? placeKey(foe, "walker")
                : placeKey(foe, e.target.slot);
            const l = line(from, to, e.side === "enemy");
            if (l) addedLines.push(l);
            added.push({ id: id(), kind: "fire", place: from });
            break;
          }
          case "returnFire": {
            const l = line(
              placeKey(e.side, e.from),
              placeKey(otherSide(e.side), e.to),
              e.side === "enemy"
            );
            if (l) addedLines.push(l);
            break;
          }
          case "hit":
            added.push({
              id: id(),
              kind: "hit",
              place: placeKey(e.side, e.slot),
              amount: e.damage,
            });
            break;
          case "walkerHit":
            added.push({
              id: id(),
              kind: "hit",
              place: placeKey(e.side, "walker"),
              amount: e.damage,
            });
            break;
          case "reveal":
            added.push({
              id: id(),
              kind: "reveal",
              place: placeKey(e.side, e.slot),
            });
            break;
          case "destroy":
            added.push({
              id: id(),
              kind: "destroy",
              place: placeKey(e.side, e.slot),
              unit: e.unit,
            });
            break;
          case "deploy":
            added.push({
              id: id(),
              kind: "deploy",
              place: placeKey(e.side, e.slot),
            });
            break;
          case "turnStart":
            text = {
              id: id(),
              text: e.side === "player" ? "Your turn" : "Enemy turn",
              tone: e.side,
            };
            break;
          case "fatigue":
            text = {
              id: id(),
              text: `${e.side === "player" ? "Your" : "Their"} deck is empty: -${e.damage}`,
              tone: "warn",
            };
            break;
          case "burn":
            if (e.side === "player") {
              text = { id: id(), text: "Hand full: card burned", tone: "warn" };
            }
            break;
          default:
            break;
        }
      }
      if (isQuick) {
        // Fast-forward: keep the numbers, skip the lines and banners.
        addedLines.length = 0;
        text = null;
      }
      if (isReducedMotion) {
        // No flying attack lines or spark bursts; numbers and banners stay
        // (CSS stills their motion).
        addedLines.length = 0;
        for (let i = added.length - 1; i >= 0; i -= 1) {
          if (added[i].kind === "fire") added.splice(i, 1);
        }
      }
      if (added.length) {
        setFx((list) => [...list, ...added]);
        const ids = new Set(added.map((f) => f.id));
        later(() => setFx((list) => list.filter((f) => !ids.has(f.id))), FX_MS);
      }
      if (addedLines.length) {
        setLines((list) => [...list, ...addedLines]);
        const ids = new Set(addedLines.map((l) => l.id));
        later(
          () => setLines((list) => list.filter((l) => !ids.has(l.id))),
          FX_MS
        );
      }
      if (text) {
        const shown = text;
        setBanner(shown);
        later(() => setBanner((b) => (b?.id === shown.id ? null : b)), 1100);
      }
    },
    [centre, later, isReducedMotion]
  );

  const play = useCallback(
    (action: Action, isQuick = false) => {
      // A double tap can land after the state moved on: ignore stale moves.
      if (!isLegal(battleRef.current, action)) return battleRef.current;
      const result = apply(battleRef.current, action);
      battleRef.current = result.state;
      setBattle(result.state);
      playEvents(result.events, isQuick);
      return result.state;
    },
    [playEvents]
  );

  // The AI's turn: one move every AI_STEP_MS, paused while hidden.
  const isEnemyTurn = battle.active === "enemy" && !battle.winner;
  const isFast = isEnemyTurn && fastRound === battle.round;
  const enemyTurnStart = useRef(true);
  useEffect(() => {
    if (!isEnemyTurn) {
      enemyTurnStart.current = true;
      return;
    }
    if (isPaused) return;
    const pace = isQuickEnemy ? QUICK_PACE : 1;
    const delay = isFast
      ? AI_FAST_MS
      : (enemyTurnStart.current ? AI_FIRST_MS : AI_STEP_MS) * pace;
    const timer = window.setTimeout(() => {
      enemyTurnStart.current = false;
      const state = battleRef.current;
      if (state.active !== "enemy" || state.winner) return;
      play(chooseAction(publicView(state, "enemy")), isFast);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [battle, isEnemyTurn, isPaused, isFast, isQuickEnemy, play]);

  useEffect(() => {
    if (!battle.winner) return;
    const timer = window.setTimeout(() => setShowEnd(true), END_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [battle.winner]);

  const targets = useMemo(
    () => targetsFor(battle, selection),
    [battle, selection]
  );
  const actions = useMemo(() => legalActions(battle), [battle]);
  const view = useMemo(() => publicView(battle, "player"), [battle]);
  const isPlayerTurn = battle.active === "player" && !battle.winner;
  const canGun = isPlayerTurn && actions.some((a) => a.type === "gun");
  const readySlots = new Set(
    actions.flatMap((a) => (a.type === "attack" ? [a.from] : []))
  );
  const isDone = isTurnDone(battle);
  const isAiming = selection?.kind === "mech" || selection?.kind === "gun";
  const isPlacing = selection?.kind === "card" && targets.size > 0;

  const fxFor = (key: PlaceKey) => fx.filter((f) => f.place === key);

  const handleCancel = () => {
    if (isEnemyTurn) setFastRound(battle.round);
    else setSelection(null);
  };

  const handlePlace = (side: Side, slot: SlotIndex) => {
    if (isEnemyTurn) {
      setFastRound(battle.round);
      return;
    }
    const target = targets.get(placeKey(side, slot));
    if (target) {
      play(target.action);
      setSelection(null);
      return;
    }
    const mech = battle.sides[side].board[slot];
    if (!mech) {
      setSelection(null);
      return;
    }
    if (side === "player" && isPlayerTurn && readySlots.has(slot)) {
      setSelection(
        selection?.kind === "mech" && selection.slot === slot
          ? null
          : { kind: "mech", slot }
      );
      return;
    }
    setSelection({ kind: "inspect", side, slot });
  };

  const handleEnemyWalker = () => {
    if (isEnemyTurn) return setFastRound(battle.round);
    const target = targets.get(placeKey("enemy", "walker"));
    if (target) {
      play(target.action);
      setSelection(null);
    } else {
      setSelection(null);
    }
  };

  const handleOwnWalker = () => {
    if (isEnemyTurn) return setFastRound(battle.round);
    if (!canGun) return setSelection(null);
    setSelection(selection?.kind === "gun" ? null : { kind: "gun" });
  };

  const handleCard = (uid: number) => {
    if (isEnemyTurn) return setFastRound(battle.round);
    setSelection(
      selection?.kind === "card" && selection.uid === uid
        ? null
        : { kind: "card", uid }
    );
  };

  const handleEndTurn = () => {
    if (!isPlayerTurn) return;
    setSelection(null);
    play({ type: "end" });
  };

  const renderRow = (side: Side, slots: readonly SlotIndex[]) => (
    <div className="flex min-h-0 flex-1 gap-2">
      {slots.map((slot) => {
        const key = placeKey(side, slot);
        const target = targets.get(key);
        const seen = view.sides[side].board[slot];
        const own = side === "player" ? battle.sides.player.board[slot] : null;
        const isSelected =
          selection?.kind === "mech" &&
          side === "player" &&
          selection.slot === slot;
        const ownReady = own !== null && isPlayerTurn && readySlots.has(slot);
        const canFire = own !== null && !!UNITS[own.unit].pattern;
        const isOwnSpent =
          canFire &&
          isPlayerTurn &&
          !!own?.hasAttacked &&
          !own.deployedThisTurn;
        const isWaking = canFire && !!own?.deployedThisTurn;
        const isDimmed =
          !!seen &&
          !target &&
          !isSelected &&
          (isAiming || (isPlacing && side === "player"));
        return (
          <Slot
            key={slot}
            side={side}
            slot={slot}
            mech={seen}
            isTarget={!!target}
            isDimmed={isDimmed}
            isReady={ownReady && !isAiming}
            isSpent={isOwnSpent}
            isWaking={isWaking}
            isSelected={isSelected}
            preview={target?.preview ?? null}
            fx={fxFor(key)}
            onTap={() => handlePlace(side, slot)}
            placeRef={placeRef(key)}
          />
        );
      })}
    </div>
  );

  const enemy = view.sides.enemy;
  const player = battle.sides.player;
  const enemyWalkerTarget = targets.get(placeKey("enemy", "walker"));

  return (
    <div
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      onClick={handleCancel}
      data-testid="hp-battle"
    >
      <div
        ref={frameRef}
        className="relative flex h-full w-full max-w-[560px] flex-col gap-2"
      >
        <div className="flex items-stretch gap-2">
          <WalkerBar
            label={enemyName}
            hull={enemy.walker}
            max={enemy.walkerMax}
            isEnemy
            isTarget={!!enemyWalkerTarget}
            isDimmed={isAiming && !enemyWalkerTarget}
            preview={enemyWalkerTarget?.preview ?? null}
            fx={fxFor(placeKey("enemy", "walker"))}
            onTap={handleEnemyWalker}
            placeRef={placeRef(placeKey("enemy", "walker"))}
            testId="hp-walker-enemy"
          />
          <div
            className={`${DISPLAY} flex shrink-0 flex-col justify-center rounded-xl border border-[#7f1d1d]/60 bg-[#1a232d]/70 px-2.5 text-right text-xs leading-snug font-semibold text-[#e6edf0]/80`}
          >
            <span>deck {enemy.deckCount}</span>
            <span>hand {enemy.handCount}</span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2">
          {renderRow("enemy", BACK)}
          {renderRow("enemy", FRONT)}
          <div
            aria-hidden="true"
            className="h-2.5 shrink-0 rounded-full bg-[repeating-linear-gradient(135deg,#f59e0b_0_10px,#1a2028_10px_20px)] opacity-80 shadow-[0_0_14px_rgba(245,158,11,.35)]"
          />
          {renderRow("player", FRONT)}
          {renderRow("player", BACK)}
        </div>

        <div className="flex items-stretch gap-2">
          <WalkerBar
            label="Your Walker"
            hull={player.walker}
            max={player.walkerMax}
            isEnemy={false}
            isTarget={false}
            isActive={canGun && !selection}
            preview={null}
            fx={fxFor(placeKey("player", "walker"))}
            onTap={handleOwnWalker}
            placeRef={placeRef(placeKey("player", "walker"))}
            testId="hp-walker-player"
          />
          <PowerPips power={player.power} maxPower={player.maxPower} />
          <button
            type="button"
            data-testid="hp-end-turn"
            disabled={!isPlayerTurn}
            onClick={(event) => {
              event.stopPropagation();
              handleEndTurn();
            }}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-16 w-24 shrink-0 px-2 text-base leading-tight font-bold disabled:opacity-40 sm:w-28 ${
              isDone ? "hp-pulse" : ""
            }`}
          >
            END TURN
          </button>
        </div>

        <p
          data-testid="hp-info"
          aria-live="polite"
          className="line-clamp-2 min-h-[2.5rem] px-1 text-center text-[13px] leading-tight text-[#e6edf0]/90"
        >
          {infoLine(battle, selection, targets.size > 0)}
        </p>

        <Hand
          cards={player.hand}
          power={player.power}
          selectedUid={selection?.kind === "card" ? selection.uid : null}
          isPlayerTurn={isPlayerTurn}
          onTap={handleCard}
        />

        {/* safe-area-ok: attack lines over the board, nothing touchable */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
        >
          {lines.map((l) => (
            <g key={l.id}>
              <line
                x1={l.x1}
                y1={l.y1}
                x2={l.x2}
                y2={l.y2}
                strokeWidth={6}
                strokeLinecap="round"
                className={`hp-line ${l.isEnemy ? "stroke-[#ef4444]/50" : "stroke-[#ffc145]/50"}`}
              />
              <line
                x1={l.x1}
                y1={l.y1}
                x2={l.x2}
                y2={l.y2}
                strokeWidth={2.5}
                strokeLinecap="round"
                className={`hp-line ${l.isEnemy ? "stroke-[#fecaca]" : "stroke-[#fff7d6]"}`}
              />
              <circle
                cx={l.x2}
                cy={l.y2}
                r={9}
                className={`hp-line ${l.isEnemy ? "fill-[#ef4444]/60" : "fill-[#ffc145]/60"}`}
              />
            </g>
          ))}
        </svg>

        {banner && (
          <div
            key={banner.id}
            className="pointer-events-none absolute inset-x-0 top-[38%] z-40 flex justify-center"
          >
            <span
              className={`hp-banner ${DISPLAY} rounded-xl border-2 px-5 py-2 text-2xl font-bold shadow-[0_10px_30px_rgba(0,0,0,.6)] ${
                banner.tone === "player"
                  ? "border-[#ffc145] bg-[#1a1408]/90 text-[#ffc145]"
                  : banner.tone === "enemy"
                    ? "border-[#ef4444] bg-[#1a0808]/90 text-[#fca5a5]"
                    : "border-[#7dd3fc] bg-[#0b141a]/90 text-[#7dd3fc]"
              }`}
            >
              {banner.text}
            </span>
          </div>
        )}
      </div>

      {battle.winner && showEnd && (
        <EndOverlay
          winner={battle.winner}
          rounds={battle.round}
          enemyName={enemyName}
          doneLabel={doneLabel}
          onDone={() => onDone(battle)}
        />
      )}
    </div>
  );
}
