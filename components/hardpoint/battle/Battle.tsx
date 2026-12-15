"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { chooseAction } from "@/lib/hardpoint/battle/ai";
import {
  ORDERS,
  UNITS,
  backOf,
  frontOf,
  isOrder,
  laneOf,
} from "@/lib/hardpoint/battle/cards";
import { apply, isLegal, legalActions } from "@/lib/hardpoint/battle/engine";
import { FACTIONS, gunDamage } from "@/lib/hardpoint/battle/factions";
import type {
  Action,
  BattleEvent,
  BattleState,
  FactionId,
  Side,
  SlotIndex,
} from "@/lib/hardpoint/battle/types";
import { isHidden, otherSide, publicView } from "@/lib/hardpoint/battle/view";
import { cloakedLine } from "@/lib/hardpoint/guide";
import { type Trigger, victoryLine } from "@/lib/hardpoint/commander/chatter";
import {
  type Commander,
  leaderOf,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { commanderMove } from "@/lib/hardpoint/match";
import type { PaintId } from "../art/art";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import CommanderChip from "../commander/CommanderChip";
import CommanderDefeat from "../commander/CommanderDefeat";
import Portrait, { PORTRAIT_TILE } from "../commander/Portrait";
import SpeechBubble from "../commander/SpeechBubble";
import { useChatter } from "../commander/useChatter";
import useHardpointLayout from "../useHardpointLayout";
import WalkerBlast from "../commander/WalkerBlast";
import { NEON_TEXT, SIDE_NEON } from "../faction/factionStyle";
import TraitBadge from "../faction/TraitBadge";
import TraitPanel from "../faction/TraitPanel";
import { colourClass } from "../tree/looks";
import VictoryBanner from "../tree/VictoryBanner";
import PrestigeMark from "../seasons/PrestigeMark";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  PANEL,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { cardName, statLine } from "./cardName";
import EndOverlay from "./EndOverlay";
import {
  type Hit,
  biggestHits,
  hitsTaken,
} from "@/lib/hardpoint/battle/hitLog";
import {
  type Banner,
  FX_MS,
  type Fx,
  type FxLine,
  type FxLineKind,
  LINE_MS,
  PLAYED_MS,
  type PlayedCard,
  type SlideFrom,
} from "./fx";
import Hand from "./Hand";
import { PaintProvider, wornPaint } from "./PaintContext";
import PlayedOrder from "./PlayedOrder";
import PowerPips from "./PowerPips";
import Slot from "./Slot";
import {
  type PlaceKey,
  type Selection,
  type TargetOption,
  orderPlaces,
  placeKey,
  targetsFor,
} from "./targeting";
import WalkerBar, { type GunState } from "./WalkerBar";

interface BattleProps {
  /** Where to start: a new battle, or one restored from the save. */
  initial: BattleState;
  /** The commander's name, for the Walker bar and the result. */
  enemyName: string;
  /** Play the enemy's turns at speed (a setting). */
  isQuickEnemy?: boolean;
  /** The result's button ("Back to battles"). */
  doneLabel: string;
  onDone: (state: BattleState) => void;
  /** Reports every new state (the save and the test hooks). */
  onState?: (state: BattleState) => void;
  /** Hold the enemy's turn (the How to play guide is open over the battle). */
  isPaused?: boolean;
  /** Opens the How to play guide; no "?" button without it. */
  onHelp?: () => void;
  /** Who you're fighting: their face, their lines, their last words. */
  commander?: Commander | null;
  /** The Commander chatter setting (speech bubbles). */
  isChatterOn?: boolean;
  /** Test hooks: say a line for this trigger (`n` bumps to say another). */
  forcedLine?: { trigger: Trigger; n: number } | null;
  /**
   * What your cards wear from your faction's tree (0.17.0): a paint and a
   * trim on your own cards only, and a banner when you win.
   */
  colours?: Equipped | null;
  /**
   * The classes your cards wear, prestige Colours included (0.21.0);
   * `colours`' paint and trim when left out.
   */
  look?: string;
  /**
   * The paint your mechs wear (0.26.0), prestige paints included;
   * `colours`' paint when left out. Painted art is a picture of its own.
   */
  paint?: PaintId | null;
  /** Your faction's prestige marks (0.21.0), on your Walker. */
  marks?: number;
  /** Fight it again from the loss card (a drill, 0.18.0). */
  onAgain?: () => void;
}

/** Milliseconds between the AI's moves, and before its first. */
const AI_STEP_MS = 450;
const AI_FIRST_MS = 750;
const AI_FAST_MS = 60;
/** The quick-enemy setting: same effects, shorter waits. */
const QUICK_PACE = 0.4;
/** Let the last blow land before the result covers the board. */
const END_DELAY_MS = 1100;
/** Their Walker blowing up takes a moment longer (the Warlord's longer still). */
const BLAST_DELAY_MS = 1700;
const BOSS_BLAST_DELAY_MS = 2100;

/** What to tap for each kind of order. */
const ORDER_AIM_WORDS = {
  enemyLane: "Tap a lane.",
  enemyMech: "Tap one.",
  ownMech: "Tap one.",
  ownMechOrWalker: "Tap one.",
  enemySlot: "Tap an enemy slot.",
  enemyAnySlot: "Tap an enemy slot.",
  ownSide: "Tap one of your lit mechs to play it.",
} as const;

const FRONT: readonly SlotIndex[] = [0, 1, 2];
const BACK: readonly SlotIndex[] = [3, 4, 5];

/** The info line while an order just played is up: its whole rule. */
function playedLine({ card, side }: PlayedCard): string {
  if (!isOrder(card.unit)) return "";
  const order = ORDERS[card.unit];
  return `${side === "player" ? "You play" : "They play"} ${order.name}: ${order.rule}`;
}

/** A lane order's target (Barrage, Scan): outlined as one column. */
function isLaneTarget(target: TargetOption | undefined): boolean {
  return (
    target?.action.type === "order" && target.action.target.kind === "lane"
  );
}

function infoLine(
  state: BattleState,
  selection: Selection,
  targets: ReadonlyMap<PlaceKey, TargetOption>
): string {
  const player = state.sides.player;
  if (state.winner) return "";
  if (state.active === "enemy") return "Enemy turn. Tap to speed it up.";
  if (selection?.kind === "card") {
    const card = player.hand.find((c) => c.uid === selection.uid);
    if (!card) return "";
    if (isOrder(card.unit)) {
      const order = ORDERS[card.unit];
      const how =
        order.cost > player.power
          ? `Needs ${order.cost} power.`
          : targets.size === 0
            ? "Nothing to aim it at right now."
            : ORDER_AIM_WORDS[order.aim];
      return `${order.name}, ${order.cost} power: ${order.rule} ${how}`;
    }
    const def = UNITS[card.unit];
    const short =
      def.cost > player.power
        ? ` Needs ${def.cost} power.`
        : def.deploy === "back"
          ? " Tap an empty back-row slot of yours."
          : def.deploy === "front"
            ? " Tap an empty front-row slot of yours."
            : " Tap an empty slot of yours.";
    return `${cardName(card)}, ${def.cost} power (${statLine(def.atk, def.hull)}). ${def.rule}${short}`;
  }
  const gun = gunDamage(player.faction);
  if (selection?.kind === "gun") {
    return `Walker gun: ${gun} damage to a revealed enemy mech, once a turn.`;
  }
  if (selection?.kind === "trait") {
    const faction = state.sides[selection.side].faction;
    if (!faction) return "";
    const info = FACTIONS[faction];
    const whose = selection.side === "player" ? "Your" : "Their";
    return `${whose} trait, ${info.traitName}: ${info.traitRule}`;
  }
  if (selection?.kind === "mech") {
    const mech = player.board[selection.slot];
    if (!mech) return "";
    const name = cardName(mech);
    const options = [...targets.values()];
    const canHit = options.some((t) => t.action.type === "attack");
    const canStep = options.some((t) => t.action.type === "move");
    const stats = `${name} (${statLine(mech.atk, mech.hull)})`;
    if (canHit && canStep) {
      return `${stats}: tap an enemy it can reach, or Move to step one slot.`;
    }
    if (canHit) return `${stats}: tap an enemy it can reach.`;
    if (canStep) {
      return `${stats}: tap Move to step one slot. Nothing to fire at from here.`;
    }
    return `${name}: nothing in reach.`;
  }
  if (selection?.kind === "inspect") {
    const seen = publicView(state, "player").sides[selection.side].board[
      selection.slot
    ];
    if (!seen) return "";
    if (isHidden(seen)) {
      return cloakedLine(seen.cost, state.sides[selection.side].faction);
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
    const legs =
      selection.side === "player" && def.legs
        ? seen.hasMoved
          ? " Stepped this turn."
          : " Legs: can step one slot a turn."
        : "";
    const jammed = seen.jammed ? " Jammed for a turn." : "";
    const charged =
      seen.boost > 0 ? ` Overcharged: +${seen.boost} on its next shot.` : "";
    const held = seen.shielded
      ? " Holding the line: the next hit does nothing."
      : "";
    return `${cardName(seen)} (${statLine(seen.atk, seen.hull)}). ${def.rule}${status}${legs}${jammed}${charged}${held}`;
  }
  if (selection?.kind === "walker") {
    if (selection.side === "enemy") {
      return "Enemy Walker: a mech can fire at it when its own lane has no enemy mechs.";
    }
    return player.gunUsed
      ? "Your Walker gun has fired this turn. It's ready again next turn."
      : `Your Walker gun: ${gun} damage to a revealed enemy mech, once a turn. Nothing revealed to hit yet.`;
  }
  // The same words every turn: the game doesn't point at moves.
  return "Your turn. Tap anything to read it.";
}

/**
 * A Walker gun chip, for that side's own turn: "used" while it is that
 * side's turn and the gun has fired; "fired" (it shot last turn, and is
 * ready again on its next one) while the other side moves.
 */
export function gunState(battle: BattleState, side: Side): GunState {
  if (!battle.sides[side].gunUsed) return "available";
  return battle.active === side ? "used" : "fired";
}

interface Point {
  x: number;
  y: number;
}

/** Which way a card that moved from `a` to `b` slides in from, on screen. */
function slideFrom(a: Point | null, b: Point | null): SlideFrom | null {
  if (!a || !b) return null;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "above" : "below";
}

/**
 * A shot's light: a white core in its side's neon (`--hp-neon`, set on each
 * line's group).
 */
const LINE_TONE = {
  glow: "stroke-[var(--hp-neon,#ffd400)]",
  core: "stroke-white",
  end: "fill-white",
} as const;

interface AttackLineProps {
  line: FxLine;
  /** The class that sets its side's neon. */
  neon: string;
}

/**
 * One shot across the board, from the shooter to what it hit. A Walker gun
 * is a thin dashed tracer; enemy shots and guns linger a little longer.
 */
function AttackLine({ line: l, neon }: AttackLineProps) {
  const midX = (l.x1 + l.x2) / 2;
  const midY = (l.y1 + l.y2) / 2;
  const label = l.label && (
    <text
      x={midX}
      y={midY - 8}
      textAnchor="middle"
      className={`hp-label ${DISPLAY} fill-white stroke-black text-[17px] font-semibold [paint-order:stroke] [stroke-width:5px]`}
    >
      {l.label}
    </text>
  );
  if (l.kind === "gun") {
    return (
      <g className={neon}>
        <line
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          strokeWidth={2}
          strokeLinecap="round"
          className="hp-tracer stroke-white"
        />
        <circle cx={l.x2} cy={l.y2} r={3} className="hp-label fill-white" />
        {label}
      </g>
    );
  }
  if (l.kind === "scan") {
    return (
      <g className={neon}>
        <line
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          strokeWidth={16}
          strokeLinecap="round"
          className="hp-scan stroke-white/15"
        />
        <line
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          strokeWidth={2}
          strokeLinecap="round"
          className="hp-tracer stroke-white"
        />
        {label}
      </g>
    );
  }
  const tone = LINE_TONE;
  if (l.kind === "drones") {
    // Three dotted paths fanning out and back in: a small swarm.
    const dx = l.x2 - l.x1;
    const dy = l.y2 - l.y1;
    const length = Math.hypot(dx, dy) || 1;
    return (
      <g className={neon}>
        {[-24, 0, 24].map((offset) => {
          const cx = midX + (-dy / length) * offset;
          const cy = midY + (dx / length) * offset;
          return (
            <path
              key={offset}
              d={`M${l.x1} ${l.y1} Q${cx} ${cy} ${l.x2} ${l.y2}`}
              fill="none"
              strokeWidth={2.5}
              strokeLinecap="round"
              className={`hp-drones ${tone.core}`}
            />
          );
        })}
        <circle cx={l.x2} cy={l.y2} r={4} className={`hp-label ${tone.end}`} />
        {label}
      </g>
    );
  }
  const isReturn = l.kind === "returnFire";
  const animation = l.isEnemy ? "hp-line-slow" : "hp-line";
  return (
    <g className={neon}>
      <g className="opacity-60">
        <line
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          strokeWidth={isReturn ? 4 : 7}
          strokeLinecap="round"
          className={`${animation} ${tone.glow}`}
        />
      </g>
      <line
        x1={l.x1}
        y1={l.y1}
        x2={l.x2}
        y2={l.y2}
        strokeWidth={isReturn ? 1 : 2}
        strokeLinecap="round"
        className={`${animation} ${tone.core}`}
      />
      <circle
        cx={l.x2}
        cy={l.y2}
        r={isReturn ? 3 : 4.5}
        className={`${animation} ${tone.end}`}
      />
      {label}
    </g>
  );
}

/** One battle against the computer: the board, the hand and the AI's turn. */
export default function Battle({
  initial,
  enemyName,
  isQuickEnemy = false,
  doneLabel,
  onDone,
  onState,
  isPaused: isHeld = false,
  onHelp,
  commander = null,
  isChatterOn = true,
  forcedLine = null,
  colours = null,
  look,
  paint,
  marks = 0,
  onAgain,
}: BattleProps) {
  const [battle, setBattle] = useState<BattleState>(initial);
  const [selection, setSelection] = useState<Selection>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [lines, setLines] = useState<FxLine[]>([]);
  const [banner, setBanner] = useState<Banner | null>(null);
  /** An order just played, face-up for a moment (either side's). */
  const [played, setPlayed] = useState<PlayedCard | null>(null);
  /** The page is hidden. */
  const [isHiddenPause, setIsHiddenPause] = useState(false);
  /** The round whose enemy turn the player asked to fast-forward. */
  const [fastRound, setFastRound] = useState<number | null>(null);
  const [showEnd, setShowEnd] = useState(false);
  /** The hits you took this visit, for "What hit you" on a loss. */
  const [hits, setHits] = useState<Hit[]>([]);

  const battleRef = useRef(battle);
  const frameRef = useRef<HTMLDivElement>(null);
  /** phone: the tuned column; tall and wide: an iPad's room (0.21.1). */
  const layout = useHardpointLayout();
  const isRoomy = layout !== "phone";
  const isWide = layout === "wide";
  const places = useRef(new Map<PlaceKey, HTMLElement>());
  const nextId = useRef(1);
  /** Pending effect timers (clearing fx, lines and banners). */
  const timers = useRef(new Set<number>());
  const chatter = useChatter({ commander, battle, isChatterOn });
  const { react: reactToEvents, clear: clearChatter, say } = chatter;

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
      setIsHiddenPause(true);
      // Effects are moment-to-moment: drop them rather than let them pile
      // up or fire against a hidden page.
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current.clear();
      setFx([]);
      setLines([]);
      setBanner(null);
      setPlayed(null);
      clearChatter();
    },
    onVisible: () => setIsHiddenPause(false),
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

  /** A place's middle in frame pixels; `part`: a selector for a child in it. */
  const centre = useCallback((key: PlaceKey, part?: string) => {
    const place = places.current.get(key);
    const el = (part && place?.querySelector<HTMLElement>(part)) || place;
    const frame = frameRef.current;
    if (!el || !frame) return null;
    const r = el.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    return {
      x: r.left - f.left + r.width / 2,
      y: r.top - f.top + r.height / 2,
    };
  }, []);

  /**
   * Turns engine events into effects: lines, shakes, numbers, flips. `after`
   * is the state they led to (a shooter's slot that still looks empty to
   * the player is an unseen Stalker).
   */
  const playEvents = useCallback(
    (events: BattleEvent[], isQuick: boolean, after: BattleState) => {
      const seenAfter = publicView(after, "player");
      const added: Fx[] = [];
      const addedLines: FxLine[] = [];
      let text: Banner | null = null;
      let card: PlayedCard | null = null;
      /** A place the player can see (an unseen Stalker's slot shows nothing). */
      const isSeen = (side: Side, slot: SlotIndex) =>
        !!seenAfter.sides[side].board[slot];
      const id = () => nextId.current++;
      const line = (
        from: PlaceKey,
        to: PlaceKey,
        isEnemy: boolean,
        kind: FxLineKind,
        label: string | null = null
      ): FxLine | null => {
        // A Walker gun's tracer leaves from its Gun chip.
        const a = centre(from, kind === "gun" ? "[data-gun]" : undefined);
        const b = centre(to);
        return a && b
          ? {
              id: id(),
              x1: a.x,
              y1: a.y,
              x2: b.x,
              y2: b.y,
              isEnemy,
              kind,
              label,
            }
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
            const isGun = e.from === "walker";
            const shooter =
              e.from === "walker" ? null : after.sides[e.side].board[e.from];
            const isDrones = !!shooter && !!UNITS[shooter.unit].pattern?.remote;
            // Fired from a slot that still looks empty to the player: it
            // stays unnamed (a Stalker is only named when it is revealed).
            const isUnseen =
              e.from !== "walker" && !seenAfter.sides.enemy.board[e.from];
            const isOwnUnseen =
              e.side === "player" &&
              !!shooter &&
              UNITS[shooter.unit].stealth &&
              !shooter.revealed;
            // Only a mech that reaches any lane can fire across: say so.
            const isAcross =
              !isGun &&
              e.target.kind === "mech" &&
              laneOf(e.from as SlotIndex) !== laneOf(e.target.slot);
            const label = isGun
              ? "Walker gun"
              : isDrones
                ? "Drones"
                : e.side === "enemy" && isUnseen
                  ? "Unseen"
                  : isOwnUnseen
                    ? "Unseen"
                    : isAcross
                      ? "Any lane"
                      : null;
            const l = line(
              from,
              to,
              e.side === "enemy",
              isGun ? "gun" : isDrones ? "drones" : "attack",
              label
            );
            if (l) addedLines.push(l);
            added.push({ id: id(), kind: "fire", place: from });
            break;
          }
          case "scan": {
            const foe = otherSide(e.side);
            const l = line(
              placeKey(e.side, e.slot),
              placeKey(foe, backOf(e.lane)),
              e.side === "enemy",
              "scan",
              e.kind === "lane" ? "Spotted" : "Ping"
            );
            if (l) addedLines.push(l);
            for (const slot of [frontOf(e.lane), backOf(e.lane)]) {
              added.push({
                id: id(),
                kind: "scan",
                place: placeKey(foe, slot),
              });
            }
            break;
          }
          case "order": {
            card = { id: id(), card: e.card, side: e.side };
            if (!isOrder(e.card.unit)) break;
            const order = e.card.unit;
            const places = orderPlaces(
              order,
              e.target,
              e.side,
              seenAfter.sides[e.side].board
            );
            if (order === "scan" && e.target.kind === "lane") {
              const foe = otherSide(e.side);
              const l = line(
                placeKey(e.side, "walker"),
                placeKey(foe, backOf(e.target.lane)),
                e.side === "enemy",
                "scan",
                "Scan"
              );
              if (l) addedLines.push(l);
            }
            const kind =
              order === "scan" || order === "flare"
                ? "scan"
                : order === "barrage" || order === "orbitalLance"
                  ? "shell"
                  : order === "emp" || order === "blackout"
                    ? "emp"
                    : order === "overcharge" ||
                        order === "allIn" ||
                        order === "holdTheLine"
                      ? "charge"
                      : null;
            if (!kind) break;
            for (const place of places) {
              const [side, at] = place.split("-") as [Side, string];
              // Lanes show whole; a mech shows only if the player can see it.
              if (
                e.target.kind === "mech" &&
                !isSeen(side, Number(at) as SlotIndex)
              ) {
                continue;
              }
              added.push({ id: id(), kind, place });
            }
            break;
          }
          case "repair": {
            if (e.target.kind === "mech" && !isSeen(e.side, e.target.slot)) {
              break;
            }
            added.push({
              id: id(),
              kind: "heal",
              place:
                e.target.kind === "walker"
                  ? placeKey(e.side, "walker")
                  : placeKey(e.side, e.target.slot),
              amount: e.amount,
            });
            break;
          }
          case "blocked":
            text = {
              id: id(),
              text:
                e.side === "player"
                  ? "Something is in the way! Shot spent"
                  : "They ran into your Stalker",
              tone: "warn",
            };
            break;
          case "returnFire": {
            const l = line(
              placeKey(e.side, e.from),
              placeKey(otherSide(e.side), e.to),
              e.side === "enemy",
              "returnFire"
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
          case "fade":
            // Fade (the Quiet): the card turns face-down again.
            added.push({
              id: id(),
              kind: "fade",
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
          case "move": {
            // An unseen Stalker's step stays unseen.
            if (!seenAfter.sides[e.side].board[e.to]) break;
            const from = slideFrom(
              centre(placeKey(e.side, e.from)),
              centre(placeKey(e.side, e.to))
            );
            if (from) {
              added.push({
                id: id(),
                kind: "move",
                place: placeKey(e.side, e.to),
                from,
              });
            }
            break;
          }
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
      // Reduced motion keeps every line and glow (so who hit what still
      // reads); the CSS turns their motion into a plain fade.
      if (isQuick) {
        // Fast-forward: keep the numbers, skip the lines and banners.
        addedLines.length = 0;
        text = null;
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
          LINE_MS
        );
      }
      if (text) {
        const shown = text;
        setBanner(shown);
        later(() => setBanner((b) => (b?.id === shown.id ? null : b)), 1100);
      }
      // A played order always shows, fast-forward too: it is face-up news.
      if (card) {
        const shown = card;
        setPlayed(shown);
        later(
          () => setPlayed((p) => (p?.id === shown.id ? null : p)),
          isQuick ? PLAYED_MS / 2 : PLAYED_MS
        );
      }
    },
    [centre, later]
  );

  const play = useCallback(
    (action: Action, isQuick = false) => {
      // A double tap can land after the state moved on: ignore stale moves.
      if (!isLegal(battleRef.current, action)) return battleRef.current;
      const result = apply(battleRef.current, action);
      const taken = hitsTaken(battleRef.current, result.events);
      if (taken.length > 0) setHits((h) => [...h, ...taken]);
      battleRef.current = result.state;
      setBattle(result.state);
      playEvents(result.events, isQuick, result.state);
      reactToEvents(result.events, result.state, isQuick);
      return result.state;
    },
    [playEvents, reactToEvents]
  );

  /** Only a new request (its `n`) says something. */
  const lastForced = useRef(0);
  useEffect(() => {
    if (!forcedLine || forcedLine.n === lastForced.current) return;
    lastForced.current = forcedLine.n;
    say(forcedLine.trigger);
  }, [forcedLine, say]);

  // The AI's turn: one move every AI_STEP_MS, paused while hidden.
  const isPaused = isHiddenPause || isHeld;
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
      // The commander plays as sharply as they do; with no commander
      // (an old test path) the plain AI moves.
      const move = commander
        ? commanderMove(state, commander)
        : chooseAction(publicView(state, "enemy"));
      play(move, isFast);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [battle, isEnemyTurn, isPaused, isFast, isQuickEnemy, play, commander]);

  /** Their Walker is down: it blows apart before the scene takes over. */
  const isBlast = battle.winner === "player" && !!commander;
  const isBossBlast = isBlast && !!commander?.isBoss;
  useEffect(() => {
    if (!battle.winner) return;
    const delay = isBossBlast
      ? BOSS_BLAST_DELAY_MS
      : isBlast
        ? BLAST_DELAY_MS
        : END_DELAY_MS;
    const timer = window.setTimeout(() => setShowEnd(true), delay);
    return () => window.clearTimeout(timer);
  }, [battle.winner, isBlast, isBossBlast]);

  const targets = useMemo(
    () => targetsFor(battle, selection),
    [battle, selection]
  );
  const actions = useMemo(() => legalActions(battle), [battle]);
  const view = useMemo(() => publicView(battle, "player"), [battle]);
  const isPlayerTurn = battle.active === "player" && !battle.winner;
  const canGun = isPlayerTurn && actions.some((a) => a.type === "gun");
  /** Your mechs that can still act: fire, or step (Legs). */
  const readySlots = new Set(
    actions.flatMap((a) =>
      a.type === "attack" || a.type === "move" ? [a.from] : []
    )
  );
  const player = battle.sides.player;
  const selectedCard =
    selection?.kind === "card"
      ? (player.hand.find((c) => c.uid === selection.uid) ?? null)
      : null;
  /** An order picked up: its targets light, everything else dims. */
  const isOrderAim =
    !!selectedCard && isOrder(selectedCard.unit) && targets.size > 0;
  const isAiming =
    selection?.kind === "mech" || selection?.kind === "gun" || isOrderAim;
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
      const next = play(target.action);
      // A step keeps the mech picked up, so it can still fire from there.
      const to = target.action.type === "move" ? target.action.to : null;
      const canAct =
        to !== null &&
        legalActions(next).some(
          (a) => (a.type === "attack" || a.type === "move") && a.from === to
        );
      setSelection(canAct && to !== null ? { kind: "mech", slot: to } : null);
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
      return;
    }
    setSelection(
      selection?.kind === "walker" ? null : { kind: "walker", side: "enemy" }
    );
  };

  const handleOwnWalker = () => {
    if (isEnemyTurn) return setFastRound(battle.round);
    const target = targets.get(placeKey("player", "walker"));
    if (target) {
      play(target.action);
      setSelection(null);
      return;
    }
    if (!canGun) {
      return setSelection(
        selection?.kind === "walker" ? null : { kind: "walker", side: "player" }
      );
    }
    setSelection(selection?.kind === "gun" ? null : { kind: "gun" });
  };

  const handleTrait = (side: Side) => {
    if (isEnemyTurn) return setFastRound(battle.round);
    setSelection(
      selection?.kind === "trait" && selection.side === side
        ? null
        : { kind: "trait", side }
    );
  };

  /**
   * The faction a side's cards look like: its own, or for a side playing
   * without a trait (a drill, 0.16.0) its commander's, so the backs and
   * frames still wear their colours. Looks only: no trait comes with it.
   */
  const lookOf = (side: Side): FactionId | null =>
    battle.sides[side].faction ??
    (side === "enemy" ? (commander?.faction ?? null) : null);

  /** Sets a side's neon for everything inside (yours is also the page's). */
  const neonOf = (side: Side): string => {
    const faction = lookOf(side);
    return faction ? SIDE_NEON[faction] : "";
  };

  /** A side's trait badge and, while it is open, its panel. */
  const traitFor = (side: Side) => {
    const faction = battle.sides[side].faction;
    if (!faction) return { badge: undefined, panel: undefined };
    const isOpen = selection?.kind === "trait" && selection.side === side;
    return {
      badge: (
        <TraitBadge
          faction={faction}
          isOpen={isOpen}
          onTap={() => handleTrait(side)}
          testId={`hp-trait-${side}`}
          isBig={isRoomy}
        />
      ),
      panel: isOpen ? (
        <TraitPanel
          faction={faction}
          placement={side === "enemy" ? "below" : "above"}
          testId={`hp-trait-panel-${side}`}
        />
      ) : undefined,
    };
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

  /** Your paint and trim: set on your half of the board and your hand. */
  const ownColours = look ?? colourClass(colours);
  const ownPaint = paint === undefined ? wornPaint(colours) : paint;

  /** Room between slots: a little more on a tablet. */
  const rowGap = isRoomy ? "gap-3" : "gap-2";

  const renderRow = (side: Side, slots: readonly SlotIndex[]) => (
    <div className={`flex min-h-0 flex-1 ${rowGap}`}>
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
        const canFire =
          own !== null && !!UNITS[own.unit].pattern && UNITS[own.unit].atk > 0;
        const isOwnSpent =
          canFire &&
          isPlayerTurn &&
          !!own?.hasAttacked &&
          !own.deployedThisTurn &&
          !readySlots.has(slot);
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
            isTarget={!!target && target.action.type !== "move"}
            isRinged={!isLaneTarget(target)}
            isMoveTarget={target?.action.type === "move"}
            isDimmed={isDimmed}
            isReady={ownReady && !isAiming}
            isSpent={isOwnSpent}
            isWaking={isWaking}
            isSelected={isSelected}
            preview={target?.preview ?? null}
            targetLabel={target?.label ?? null}
            faction={lookOf(side)}
            fx={fxFor(key)}
            onTap={() => handlePlace(side, slot)}
            placeRef={placeRef(key)}
          />
        );
      })}
    </div>
  );

  /**
   * One side's two rows. A lane order's targets get one tall outline per
   * lane, spanning both slots, rather than a ring on each.
   */
  const renderHalf = (
    side: Side,
    rows: readonly [readonly SlotIndex[], readonly SlotIndex[]]
  ) => {
    const lanes = FRONT.map((slot) =>
      isLaneTarget(targets.get(placeKey(side, slot)))
    );
    return (
      <PaintProvider value={side === "player" ? ownPaint : null}>
        <div
          data-testid={`hp-half-${side}`}
          className={`relative flex min-h-0 flex-[2] flex-col ${rowGap} ${neonOf(side)} ${side === "player" ? ownColours : ""}`}
        >
          {renderRow(side, rows[0])}
          {renderRow(side, rows[1])}
          {lanes.some(Boolean) && (
            <div
              aria-hidden="true"
              data-testid={`hp-lanes-${side}`}
              className={`pointer-events-none absolute inset-0 z-20 flex ${rowGap}`}
            >
              {lanes.map((isOn, lane) => (
                <span
                  key={lane}
                  data-testid={
                    isOn ? `hp-lane-target-${side}-${lane}` : undefined
                  }
                  className={`min-w-0 flex-1 rounded-[4px] ${isOn ? "hp-target" : ""}`}
                />
              ))}
            </div>
          )}
        </div>
      </PaintProvider>
    );
  };

  /** A lane above the board for the commander's lines (chatter on). */
  const hasLineLane = !!commander && isChatterOn;
  const lineBubble = commander &&
    hasLineLane &&
    chatter.bubble &&
    chatter.bubble.kind !== "card" && (
      <SpeechBubble
        key={`bubble-${chatter.bubble.id}`}
        commander={commander}
        bubble={chatter.bubble}
        position="top-0.5"
      />
    );
  const enemy = view.sides.enemy;
  const enemyTrait = traitFor("enemy");
  const ownTrait = traitFor("player");
  /** Your faction's leader, bobbing by your Walker (no lines in battle). */
  const ownLeader = player.faction ? leaderOf(player.faction) : null;
  const enemyWalkerTarget = targets.get(placeKey("enemy", "walker"));
  const ownWalkerTarget = targets.get(placeKey("player", "walker"));

  const enemyCounts = (
    <span
      className={`${DISPLAY} truncate leading-tight font-semibold text-[#98a2b0] ${
        isRoomy ? "text-lg" : "text-[15px]"
      }`}
    >
      Deck {enemy.deckCount} · Hand {enemy.handCount}
    </span>
  );

  const helpButton = onHelp && (
    <button
      type="button"
      data-testid="hp-help"
      aria-label="How to play, or give up"
      onClick={(event) => {
        event.stopPropagation();
        onHelp();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} flex shrink-0 items-center justify-center ${
        isRoomy ? "size-14 text-3xl" : "size-11 text-2xl"
      }`}
    >
      ?
    </button>
  );

  /** Their face, their Walker (its gun, their counts, their trait). */
  const topBar = (
    <div className={`flex items-start ${isRoomy ? "gap-4" : "gap-2"}`}>
      {commander && (
        <CommanderChip
          commander={commander}
          expression={chatter.expression}
          onTap={chatter.toggleCard}
          isBig={isRoomy}
        />
      )}
      <div className={`relative flex min-w-0 flex-1 ${neonOf("enemy")}`}>
        <WalkerBar
          label={commander ? surnameOf(commander) : enemyName}
          hull={enemy.walker}
          max={enemy.walkerMax}
          isEnemy
          isTarget={!!enemyWalkerTarget}
          isDimmed={isAiming && !enemyWalkerTarget}
          preview={enemyWalkerTarget?.preview ?? null}
          fx={fxFor(placeKey("enemy", "walker"))}
          onTap={handleEnemyWalker}
          gun={gunState(battle, "enemy")}
          gunDamage={gunDamage(enemy.faction)}
          under={enemyCounts}
          trait={enemyTrait.badge}
          panel={enemyTrait.panel}
          placeRef={placeRef(placeKey("enemy", "walker"))}
          testId="hp-walker-enemy"
          isBig={isRoomy}
        />
        {isBlast && <WalkerBlast isBig={isBossBlast} />}
      </div>
      {helpButton}
    </div>
  );

  const speechLane = hasLineLane && (
    // The commander's lines get a lane of their own, so a line never
    // hides a card in their back row.
    <div data-testid="hp-speech-lane" className="relative h-10 shrink-0">
      {lineBubble}
    </div>
  );

  const board = (
    <div className={`flex min-h-0 flex-1 flex-col ${rowGap}`}>
      {renderHalf("enemy", [BACK, FRONT])}
      <div className="relative h-2.5 shrink-0">
        <div
          aria-hidden="true"
          className={`absolute top-1/2 h-px -translate-y-1/2 bg-white shadow-[0_0_14px_2px_rgba(255,255,255,.45)] ${isWide ? "inset-x-0" : "-inset-x-3"}`}
        />
        {/* An order just played (either side's), on the line of light:
            it fits the gap between the front rows, so it never hides a
            card, End turn or the hand. The info line reads it out. */}
        {played && isOrder(played.card.unit) && (
          <div
            key={`played-${played.id}`}
            aria-hidden="true"
            data-testid="hp-played"
            data-side={played.side}
            className="pointer-events-none absolute inset-x-0 top-1/2 z-40 -mt-3 flex justify-center"
          >
            <PlayedOrder
              order={played.card.unit}
              side={played.side}
              faction={lookOf(played.side)}
            />
          </div>
        )}
      </div>
      {renderHalf("player", [FRONT, BACK])}
    </div>
  );

  const powerPips = (
    <PowerPips
      power={player.power}
      maxPower={player.maxPower}
      isBig={isRoomy}
    />
  );

  /** Your Walker, with your power under it. */
  const ownWalker = (
    <WalkerBar
      label="Your Walker"
      hull={player.walker}
      max={player.walkerMax}
      isEnemy={false}
      isTarget={!!ownWalkerTarget}
      isDimmed={isOrderAim && !ownWalkerTarget}
      gun={selection?.kind === "gun" ? "armed" : gunState(battle, "player")}
      gunDamage={gunDamage(player.faction)}
      under={powerPips}
      trait={ownTrait.badge}
      panel={ownTrait.panel}
      mark={marks > 0 ? <PrestigeMark marks={marks} size="small" /> : null}
      portrait={
        ownLeader && (
          <span
            aria-hidden="true"
            data-testid="hp-own-leader"
            data-leader={ownLeader.id}
            className={`relative shrink-0 overflow-hidden rounded-[4px] ${isRoomy ? "h-14 w-11" : "h-11 w-[34px]"} ${PORTRAIT_TILE[ownLeader.id]}`}
          >
            {/* Wider than its tile and sunk below it, so the head
                fills the tile and the bob never shows a gap. */}
            <span className="absolute -bottom-3 left-1/2 block w-[150%] -translate-x-1/2">
              <span className="hp-bob block">
                <Portrait id={ownLeader.id} className="block w-full" />
              </span>
            </span>
          </span>
        )
      }
      preview={ownWalkerTarget?.preview ?? null}
      fx={fxFor(placeKey("player", "walker"))}
      onTap={handleOwnWalker}
      placeRef={placeRef(placeKey("player", "walker"))}
      testId="hp-walker-player"
      isBig={isRoomy}
    />
  );

  const endTurn = (
    <button
      type="button"
      data-testid="hp-end-turn"
      disabled={!isPlayerTurn}
      onClick={(event) => {
        event.stopPropagation();
        handleEndTurn();
      }}
      className={`${AMBER_BUTTON} ${DISPLAY} shrink-0 leading-none font-semibold disabled:bg-[#12151b] disabled:text-[#98a2b0] ${
        isRoomy ? "h-[5.5rem] w-44 text-[34px]" : "h-14 w-[6.5rem] text-[25px]"
      }`}
    >
      End turn
    </button>
  );

  const infoText =
    played && !selection
      ? playedLine(played)
      : infoLine(battle, selection, targets);

  /**
   * What's selected, or what just happened. Beside the board (wide) it
   * reads in a framed panel at the top of the column.
   */
  const info = isWide ? (
    <div
      className={`${PANEL} relative z-20 flex min-h-[5.5rem] shrink-0 items-center px-4 py-2.5`}
    >
      <p
        data-testid="hp-info"
        aria-live="polite"
        className="line-clamp-3 w-full text-base leading-6 text-pretty"
      >
        {infoText}
      </p>
    </div>
  ) : (
    <p
      data-testid="hp-info"
      aria-live="polite"
      className={`relative z-20 line-clamp-2 shrink-0 text-pretty ${
        isRoomy ? "h-12 text-base leading-6" : "h-10 text-[13px] leading-5"
      }`}
    >
      {infoText}
    </p>
  );

  const hand = (
    <PaintProvider value={ownPaint}>
      <Hand
        className={ownColours}
        cards={player.hand}
        power={player.power}
        selectedUid={selection?.kind === "card" ? selection.uid : null}
        isPlayerTurn={isPlayerTurn}
        onTap={handleCard}
        layout={layout}
      />
    </PaintProvider>
  );

  const bannerEl = banner && (
    <div
      key={`banner-${banner.id}`}
      className={`pointer-events-none absolute top-[36%] z-40 ${isWide ? "inset-x-0" : "-inset-x-3"} ${
        banner.tone === "warn" ? "" : neonOf(banner.tone)
      }`}
    >
      <span
        className={`hp-banner ${DISPLAY} block bg-black/85 px-4 py-3 text-center leading-none font-bold ${
          banner.tone === "warn"
            ? `text-white ${isRoomy ? "text-4xl" : "text-[26px]"}`
            : `${NEON_TEXT} ${isRoomy ? "text-6xl" : "text-[44px]"}`
        }`}
      >
        {banner.text}
      </span>
    </div>
  );

  return (
    <div
      className={`flex h-full w-full justify-center ${neonOf("player")} ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      onClick={handleCancel}
      data-testid="hp-battle"
      data-layout={layout}
    >
      <div
        ref={frameRef}
        className={`relative flex h-full w-full ${
          isWide
            ? "max-w-[1400px] flex-row gap-6"
            : isRoomy
              ? "max-w-[860px] flex-col gap-2.5"
              : "max-w-[560px] flex-col gap-2"
        } ${isBlast ? "hp-quake" : ""}`}
      >
        {isWide ? (
          <>
            {/* On its side: the board fills the height on the left;
                what's selected, the hand, your Walker and End turn fill a
                column beside it, so nothing scrolls. The column is as wide
                as two rows of cards can be and still fit the height. */}
            <div className="relative flex min-w-0 flex-1 flex-col gap-2.5">
              {topBar}
              {speechLane}
              {board}
              {bannerEl}
            </div>
            <div
              data-testid="hp-side"
              className="flex w-[min(52%,calc((100vh-300px)*1.1))] shrink-0 flex-col gap-3"
            >
              {info}
              <div className="flex min-h-0 flex-1 flex-col justify-center">
                {hand}
              </div>
              <div className="flex items-start gap-4">
                {ownWalker}
                {endTurn}
              </div>
            </div>
          </>
        ) : (
          <>
            {topBar}
            {speechLane}
            {board}
            <div className={`flex items-start ${isRoomy ? "gap-5" : "gap-3"}`}>
              {ownWalker}
              {endTurn}
            </div>
            {info}
            {hand}
          </>
        )}

        {/* safe-area-ok: attack lines over the board, nothing touchable */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
        >
          {lines.map((l) => (
            <AttackLine
              key={l.id}
              line={l}
              neon={neonOf(l.isEnemy ? "enemy" : "player")}
            />
          ))}
        </svg>

        {/* The bubble and the banner count their ids apart, and siblings
            must not share a key: each key says which one it is. */}
        {commander &&
          chatter.bubble &&
          (chatter.bubble.kind === "card" || !hasLineLane) && (
            <SpeechBubble
              key={`bubble-${chatter.bubble.id}`}
              commander={commander}
              bubble={chatter.bubble}
              position={isRoomy ? "top-[6rem]" : undefined}
            />
          )}

        {!isWide && bannerEl}
      </div>

      {battle.winner === "player" && showEnd && colours?.banner && (
        <div
          className={`pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center ${SAFE_TOP}`}
        >
          {/* Smaller on a short phone, so it stays clear of the face. */}
          <VictoryBanner
            id={colours.banner}
            className="w-56 [@media(max-height:740px)]:w-44 [@media(max-height:740px)]:origin-top [@media(max-height:740px)]:scale-75"
          />
        </div>
      )}
      {battle.winner && showEnd && isBlast && commander && (
        <CommanderDefeat
          commander={commander}
          rounds={battle.round}
          doneLabel={doneLabel}
          onDone={() => onDone(battle)}
        />
      )}
      {battle.winner && showEnd && !isBlast && (
        <EndOverlay
          winner={battle.winner}
          rounds={battle.round}
          enemyName={enemyName}
          doneLabel={doneLabel}
          onDone={() => onDone(battle)}
          commander={commander}
          gloat={commander ? victoryLine(commander.id, battle.seed) : null}
          hits={biggestHits(hits)}
          onAgain={onAgain}
        />
      )}
    </div>
  );
}
