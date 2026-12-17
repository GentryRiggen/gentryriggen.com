"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { chooseAction } from "@/lib/hardpoint/battle/ai";
import {
  COMBO_RULES,
  ORDERS,
  UNITS,
  backOf,
  cardDef,
  frontOf,
  isOrder,
  laneOf,
} from "@/lib/hardpoint/battle/cards";
import {
  type Beat,
  type Holds,
  NO_HOLDS,
  beatsLength,
  DRONE_FLIGHT_MS,
  FLIGHT_MS,
  ORDER_MS,
  choreograph,
  holdsAfter,
  holdsBefore,
  withHolds,
} from "@/lib/hardpoint/battle/beats";
import {
  LINK_NAMES,
  type Link,
  newChain,
  readAction,
} from "@/lib/hardpoint/battle/chain";
import { apply, isLegal, legalActions } from "@/lib/hardpoint/battle/engine";
import { FACTIONS, gunDamage } from "@/lib/hardpoint/battle/factions";
import { isOverdriveHull, OVERDRIVES } from "@/lib/hardpoint/battle/overdrive";
import type {
  Action,
  BattleEvent,
  BattleState,
  FactionId,
  Lane,
  Side,
  SlotIndex,
} from "@/lib/hardpoint/battle/types";
import {
  isHidden,
  isUnseen as isUnseenMech,
  otherSide,
  publicView,
} from "@/lib/hardpoint/battle/view";
import { cloakedLine } from "@/lib/hardpoint/guide";
import { type Trigger, victoryLine } from "@/lib/hardpoint/commander/chatter";
import {
  type Commander,
  type CommanderId,
  leaderOf,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import {
  type Blow,
  type Rival,
  finalBlow,
} from "@/lib/hardpoint/commander/rivals";
import { attackNow, playCost } from "@/lib/hardpoint/battle/combo";
import { commanderMove } from "@/lib/hardpoint/match";
import { type PaintId, stageArt } from "../art/art";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import { type BattleSound, playSound } from "../audio/sound";
import CommanderChip from "../commander/CommanderChip";
import CommanderDefeat from "../commander/CommanderDefeat";
import Portrait, { PORTRAIT_TILE } from "../commander/Portrait";
import SpeechBubble from "../commander/SpeechBubble";
import { useChatter } from "../commander/useChatter";
import { useTell } from "../commander/useTell";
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
import ChainBurst, { linkColor } from "./ChainBurst";
import DragGhost, { type DragGhostHandle } from "./DragGhost";
import EndOverlay from "./EndOverlay";
import { fallPictures } from "./EjectFall";
import { type FallId, loadSeen, nextSeen, pickFall, saveSeen } from "./falls";
import WalkerFall from "./WalkerFall";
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
  LINK_MS,
  type LinkBurst,
  type Moment,
  PLAYED_MS,
  type PlayedCard,
  type SlideFrom,
} from "./fx";
import Hand from "./Hand";
import { PaintProvider, SideFactionProvider, wornPaint } from "./PaintContext";
import {
  SHOT_LOOK,
  type ShotLook,
  type Weight,
  dronesOf,
  shooterOf,
  weightOf,
} from "./impact/looks";
import { jolt, knock, leanIn, recoil, slamDown } from "./impact/motion";
import { nextWrecks, pickWreck, type WreckId } from "./impact/wrecks";
import { useImpactStage } from "./impact/useImpactStage";
import OverdriveMoment, { MOMENT_MS, MOMENT_SLAM_MS } from "./OverdriveMoment";
import OverdriveTab from "./OverdriveTab";
import OverdriveTile from "./OverdriveTile";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { Pilot } from "../duel/pilot";
import PilotArena from "../duel/PilotArena";
import PilotPoster from "../duel/PilotPoster";
import RankBadge from "../ranked/RankBadge";
import Arena from "./Arena";
import { damageLevel } from "./walkerDamage";
import PlayedOrder from "./PlayedOrder";
import Wire from "./Wire";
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
import { useDrag } from "./useDrag";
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
  /** Hold the enemy's turn (the pause menu is open over the battle). */
  isPaused?: boolean;
  /** Opens the pause menu (0.41.0); no pause button without it. */
  onPause?: () => void;
  /** Who you're fighting: their face, their lines, their last words. */
  commander?: Commander | null;
  /**
   * Another player's deck, flown by the computer (a duel, 0.48.0), in place
   * of a commander: a callsign, a rank and a Walker, and no lines.
   */
  pilot?: Pilot | null;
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
   * The paint your mechs wear (0.28.0), prestige paints included;
   * `colours`' paint when left out. Painted art is a picture of its own.
   */
  paint?: PaintId | null;
  /** How far your Walker is rebuilt: it stands at your side (0.31.0). */
  ownStage?: WalkerStageId;
  /** The commander whose part it wears (0.53.0: it falls in it). */
  ownTrophy?: CommanderId | null;
  /** Your faction's prestige marks (0.21.0), on your Walker. */
  marks?: number;
  /** Fight it again from the loss card (a drill, 0.18.0). */
  onAgain?: () => void;
  /** A lost battle goes back to its worst turn (0.49.0; never ranked). */
  onRetryTurn?: () => void;
  /** "What hit you" is open on a loss (training, 0.49.0). */
  isExplained?: boolean;
  /** A training fight: the top bar says so (0.52.0). */
  isTraining?: boolean;
  /** That button fights the commander again (Practice): win or lose. */
  isRematch?: boolean;
  /** Their poker face may slip (0.27.0; never in a drill). */
  hasTells?: boolean;
  /** What they remember of your last battle (0.27.0). */
  rival?: Rival;
  /** What ended the battle, the moment it ends (0.27.0). */
  onBlow?: (blow: Blow) => void;
  /**
   * A puzzle (0.34.0): one turn and no more. "Start over" takes End turn's
   * place and the way back to the map takes the pause button's.
   */
  puzzle?: { name: string; onReset: () => void; onExit: () => void };
}

/** Milliseconds between the AI's moves, and before its first. */
const AI_STEP_MS = 450;
const AI_FIRST_MS = 750;
const AI_FAST_MS = 60;
/** After a move that played in beats, the next one follows sooner. */
const AI_AFTER_BEATS_MS = 260;
/** The quick-enemy setting: same effects, shorter waits. */
const QUICK_PACE = 0.4;
/** Let the last blow land before the result covers the board. */
const END_DELAY_MS = 1100;
/** With a Walker's fall to come, the board hands over sooner (0.37.0). */
const FALL_DELAY_MS = 750;

/** The quick-enemy setting's beats. */
const BEAT_PACE = 0.65;
/** "Your turn" waits its turn after an Overdrive's "ready". */
const READY_HOLD_MS = 900;
/** When a deployed card hits the board, into its slam. */
const SLAM_MS = { light: 150, heavy: 195 } as const;
/** How near a drop may miss a place and still land. */
const DROP_GRACE_PX = 14;

/** What to tap for each kind of order. */
const ORDER_AIM_WORDS = {
  enemyLane: "Tap a lane.",
  enemyMech: "Tap one.",
  ownMech: "Tap one.",
  ownAnyMech: "Tap one.",
  ownMechOrWalker: "Tap one.",
  ownWalker: "Tap your Walker.",
  enemySlot: "Tap an enemy slot.",
  enemyAnySlot: "Tap an enemy slot.",
  ownSide: "Tap one of your lit mechs to play it.",
} as const;

/** The sound an order makes as it is played (hits bring their own). */
const ORDER_SOUND: Partial<Record<string, BattleSound>> = {
  scan: "scan",
  flare: "scan",
  emp: "emp",
  blackout: "emp",
  barrage: "shell",
  orbitalLance: "shell",
  overcharge: "charge",
  allIn: "charge",
  holdTheLine: "charge",
  getaway: "step",
  rangingShot: "scan",
  rigged: "pick",
  turncoat: "emp",
  tripwire: "pick",
  rerun: "charge",
};

const FIRE_SOUND: Record<FactionId | "neutral", BattleSound> = {
  brass: "fireBrass",
  rattlers: "fireRattlers",
  quiet: "fireQuiet",
  overwatch: "fireOverwatch",
  neutral: "fireNeutral",
};

/** A Walker's own gun: white hot, whoever's it is. */
const GUN_LOOK: ShotLook = { kind: "burst", color: "#f4f6fa", core: "#ffffff" };
const JAM_COLOR = "#f4f6fa";

/** What a drag carries: a card from the hand, or a shot from a mech. */
type DragItem =
  { kind: "card"; uid: number } | { kind: "mech"; slot: SlotIndex };

/** The shot in the air, so what it hits knows where it came from. */
interface Incoming {
  look: ShotLook;
  angle: number;
  /** It is this faction's Overdrive landing: everything is bigger. */
  overdrive?: FactionId;
}

const FRONT: readonly SlotIndex[] = [0, 1, 2];
const BACK: readonly SlotIndex[] = [3, 4, 5];

/** The info line while an order just played is up: its whole rule. */
function playedLine({ card, side }: PlayedCard): string {
  if (!isOrder(card.unit)) return "";
  const order = ORDERS[card.unit];
  return `${side === "player" ? "You play" : "They play"} ${order.name}: ${order.rule}`;
}

/** A whole lane's target (Barrage, Scan, Hammerfall): one tall outline. */
function isLaneTarget(target: TargetOption | undefined): boolean {
  const action = target?.action;
  return action?.type === "order"
    ? action.target.kind === "lane"
    : action?.type === "overdrive";
}

/** A ready Overdrive, read out: its rule, then (yours) what a tap does. */
function overdriveLine(state: BattleState, side: Side): string {
  const { faction } = state.sides[side];
  if (!faction) return "";
  const { name, rule, aim } = OVERDRIVES[faction];
  if (side === "enemy") return `Their ${name}: ${rule}`;
  const canUse = legalActions(state).some((a) => a.type === "overdrive");
  const how =
    // The lit lanes say where Hammerfall goes; its rule needs the room.
    aim === "enemyLane"
      ? ""
      : canUse
        ? " Tap again to use it."
        : " Nothing for it to do right now.";
  return `${name}: ${rule}${how}`;
}

function infoLine(
  state: BattleState,
  selection: Selection,
  targets: ReadonlyMap<PlaceKey, TargetOption>,
  isPuzzle = false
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
    const cost = playCost(player, card.unit);
    const short =
      cost > player.power
        ? ` Needs ${cost} power.`
        : targets.size === 0
          ? " No empty slot for it right now."
          : def.deploy === "back"
            ? " Tap an empty back-row slot of yours."
            : def.deploy === "front"
              ? " Tap an empty front-row slot of yours."
              : " Tap an empty slot of yours.";
    return `${cardName(card)}, ${cost} power (${statLine(def.atk, def.hull)}). ${def.rule}${short}`;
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
  if (selection?.kind === "overdrive") {
    return overdriveLine(state, selection.side);
  }
  if (selection?.kind === "mech") {
    const mech = player.board[selection.slot];
    if (!mech) return "";
    const name = cardName(mech);
    const options = [...targets.values()];
    const canHit = options.some((t) => t.action.type === "attack");
    const canStep = options.some((t) => t.action.type === "move");
    const stats = `${name} (${statLine(attackNow(state, "player", mech), mech.hull)})`;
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
    const held = seen.shielded ? " Shielded: the next hit does nothing." : "";
    const marked = seen.marked
      ? ` Marked: the next hit on it does ${COMBO_RULES.markDamage} more, until your next turn ends.`
      : "";
    const lit = seen.lit
      ? ` Lit up: mechs hit it ${COMBO_RULES.litAtk} harder this turn.`
      : "";
    const rigged = seen.rigged
      ? ` Rigged: what destroys it takes ${COMBO_RULES.rigDamage} (a gun or an order: their Walker does).`
      : "";
    const dark = seen.dark ? " Unseen until your next turn." : "";
    return `${cardName(seen)} (${statLine(attackNow(publicView(state, "player"), selection.side, seen), seen.hull)}). ${def.rule}${status}${legs}${jammed}${charged}${held}${dark}${marked}${lit}${rigged}`;
  }
  if (selection?.kind === "walker") {
    if (selection.side === "enemy") {
      return "Enemy Walker: a mech can fire at it when its own lane has no enemy mechs.";
    }
    return player.gunUsed
      ? "Your Walker gun has fired this turn. It's ready again next turn."
      : `Your Walker gun: ${gun} damage to a revealed enemy mech, once a turn. Nothing revealed to hit yet.`;
  }
  if (isPuzzle) {
    const left = state.sides.enemy.walker;
    return legalActions(state).some((a) => a.type !== "end")
      ? "Bring their Walker down this turn. Tap anything to read it."
      : `Out of moves. Their Walker has ${left} hull left.`;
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
  glow: "stroke-[var(--hp-neon,#e4ff1a)]",
  core: "stroke-white",
  end: "fill-white",
} as const;

interface AttackLineProps {
  line: FxLine;
  /** The class that sets its side's neon. */
  neon: string;
  /**
   * The canvas draws the shot itself: leave only a thin trail, so you can
   * still follow a shot to its shooter.
   */
  isTrail: boolean;
}

/**
 * One shot across the board, from the shooter to what it hit. A Walker gun
 * is a thin dashed tracer; enemy shots and guns linger a little longer.
 */
function AttackLine({ line: l, neon, isTrail }: AttackLineProps) {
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
  if (isTrail && l.kind !== "scan") {
    return (
      <g>
        <line
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          strokeWidth={1.5}
          strokeLinecap="round"
          className={`hp-trail ${LINE_TONE.core}`}
        />
        {label}
      </g>
    );
  }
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
  onPause,
  commander = null,
  pilot = null,
  isChatterOn = true,
  forcedLine = null,
  colours = null,
  look,
  paint,
  ownStage,
  ownTrophy = null,
  marks = 0,
  onAgain,
  isRematch = false,
  onRetryTurn,
  isExplained = false,
  isTraining = false,
  hasTells = false,
  rival,
  onBlow,
  puzzle,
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
  const [isFallDue, setIsFallDue] = useState(false);
  /** Which way the loser goes down (0.53.0), and what did it. */
  const [fall, setFall] = useState<FallId>("eject");
  const lastBlow = useRef<Blow | null>(null);
  /** What the board still shows as it was, while beats play (0.26.0). */
  const [holds, setHolds] = useState<Holds>(NO_HOLDS);
  /** No beats left to play: the board shows the battle as it is. */
  const [isSettled, setIsSettled] = useState(true);
  /** A chain's link, named where it paid off. */
  const [link, setLink] = useState<LinkBurst | null>(null);
  /** An Overdrive going off, over everything (0.30.0). */
  const [moment, setMoment] = useState<Moment | null>(null);
  const readyAt = useRef(-READY_HOLD_MS);
  /** Your Walker was just hit: the screen's edges flash. */
  const [hurt, setHurt] = useState<{ id: number; weight: Weight } | null>(null);
  /** The place a drag is over, when it may land there. */
  const [hovered, setHovered] = useState<PlaceKey | null>(null);
  /** Your chain this turn, and the battle's best (kept for this visit). */
  const [bestChain, setBestChain] =
    useState<ReturnType<typeof newChain>["best"]>(null);
  const chainRef = useRef(newChain("player"));
  /** The hits you took this visit, for "What hit you" on a loss. */
  const [hits, setHits] = useState<Hit[]>([]);

  const battleRef = useRef(battle);
  const frameRef = useRef<HTMLDivElement>(null);
  /** phone: the tuned column; tall and wide: an iPad's room (0.21.1). */
  const layout = useHardpointLayout();
  const isRoomy = layout === "tall" || layout === "wide";
  const isWide = layout === "wide";
  /** A phone on its side: the board at the left, the rest beside it. */
  const isSide = layout === "side";
  const places = useRef(new Map<PlaceKey, HTMLElement>());
  const nextId = useRef(1);
  /** Pending effect timers (clearing fx, lines and banners). */
  const timers = useRef(new Set<number>());
  const { canvasRef, stage } = useImpactStage();
  const isReduced = usePrefersReducedMotion();
  /** Beats still to play, in order; run early when the player moves on. */
  const pending = useRef<{ timer: number; run: () => void }[]>([]);
  const incoming = useRef<Incoming | null>(null);
  /** How mechs have been wrecked lately, so the next one is different. */
  const wrecked = useRef<readonly WreckId[]>([]);
  /** The last action played in beats: the AI follows it up sooner. */
  const hadBeats = useRef(false);
  /**
   * The battle as the board shows it: what the beats haven't reached yet
   * stays as it was, and nobody has won until the last one lands.
   */
  const shown = useMemo(() => {
    const held = withHolds(battle, holds);
    return isSettled ? held : { ...held, winner: null };
  }, [battle, holds, isSettled]);
  const chatter = useChatter({ commander, battle: shown, isChatterOn, rival });
  const { react: reactToEvents, clear: clearChatter, say } = chatter;
  const {
    tell,
    before: tellBefore,
    clear: clearTell,
  } = useTell(commander, hasTells);

  useEffect(() => {
    battleRef.current = battle;
    onState?.(battle);
  }, [battle, onState]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      pending.current.forEach((b) => window.clearTimeout(b.timer));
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
      pending.current.forEach((b) => window.clearTimeout(b.timer));
      pending.current = [];
      stage.current?.clear();
      setHolds(NO_HOLDS);
      setIsSettled(true);
      setLink(null);
      setMoment(null);
      setHurt(null);
      setFx([]);
      setLines([]);
      setBanner(null);
      setPlayed(null);
      clearChatter();
      clearTell();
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

  /** A place's middle and size in frame pixels, for the light show. */
  const boxOf = useCallback(
    (key: PlaceKey) => {
      const at = centre(key);
      const el = places.current.get(key);
      if (!at || !el) return null;
      return { ...at, width: el.offsetWidth, height: el.offsetHeight };
    },
    [centre]
  );

  /**
   * One beat of an action: its lines, numbers, flips, light and sound.
   * `before` is the battle the action was played in (a shooter whose slot
   * looked empty to the player then is an unseen Stalker) and `after` the
   * one it led to.
   */
  const playBeat = useCallback(
    (
      events: readonly BattleEvent[],
      isQuick: boolean,
      before: BattleState,
      after: BattleState,
      made: Link | null,
      isFinish: boolean
    ) => {
      const seenBefore = publicView(before, "player");
      const seenAfter = publicView(after, "player");
      /** Light and knocks: not when skipping ahead, or asked for less. */
      const isLive = !isQuick && !isReduced;
      const show = isLive ? stage.current : null;
      const el = (key: PlaceKey) =>
        isLive ? places.current.get(key) : undefined;
      const chain = made?.count ?? 0;
      const sound: typeof playSound = (name, options) => {
        if (!isQuick) playSound(name, options);
      };
      /** A hit landed here: knock it, light it, shake the board. */
      const land = (key: PlaceKey, damage: number): Weight => {
        const shot = incoming.current;
        const weight =
          isFinish || shot?.overdrive ? 3 : weightOf(damage, chain);
        const at = boxOf(key);
        // Hammerfall: a column of light on each thing it hits.
        if (at && shot?.overdrive) show?.lance(at, shot.look);
        const look = shot?.look ?? SHOT_LOOK.neutral;
        const angle = shot?.angle ?? Math.PI / 2;
        if (at) show?.impact(at, angle, look, weight);
        knock(el(key), angle, weight);
        if (isLive) jolt(frameRef.current, weight);
        return weight;
      };
      const added: Fx[] = [];
      const addedLines: FxLine[] = [];
      let text: Banner | null = null;
      let card: PlayedCard | null = null;
      /** A place the player can see (an unseen Stalker's slot shows nothing). */
      const isSeen = (side: Side, slot: SlotIndex) =>
        !!seenAfter.sides[side].board[slot] ||
        !!seenBefore.sides[side].board[slot];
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
              e.from === "walker" ? null : before.sides[e.side].board[e.from];
            const isDrones = !!shooter && !!UNITS[shooter.unit].pattern?.remote;
            // Fired from a slot that still looks empty to the player: it
            // stays unnamed (a Stalker is only named when it is revealed).
            const isUnseen =
              e.from !== "walker" && !seenBefore.sides.enemy.board[e.from];
            const isOwnUnseen =
              e.side === "player" && !!shooter && isUnseenMech(shooter);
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
            const a = centre(from, isGun ? "[data-gun]" : undefined);
            const b = centre(to);
            const faction = shooter ? UNITS[shooter.unit].faction : "neutral";
            const base = isGun ? GUN_LOOK : SHOT_LOOK[faction];
            const look = isDrones ? dronesOf(base) : base;
            const angle = a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
            incoming.current = { look, angle };
            if (a && b) {
              const flight = isDrones ? DRONE_FLIGHT_MS : FLIGHT_MS;
              show?.shot(a, b, look, flight, weightOf(e.damage, chain));
            }
            if (!isGun && !isUnseen) recoil(el(from), angle);
            sound(
              isGun ? "fireGun" : isDrones ? "fireDrones" : FIRE_SOUND[faction]
            );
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
            sound("scan");
            break;
          }
          case "order": {
            card = { id: id(), card: e.card, side: e.side };
            if (!isOrder(e.card.unit)) break;
            const order = e.card.unit;
            const played = ORDER_SOUND[order];
            if (played) sound(played);
            // They know a trap was set, never where.
            if (ORDERS[order].secret && e.side === "enemy") break;
            // What an order drops comes from above, in its faction's light.
            const faction = ORDERS[order].faction;
            incoming.current = { look: SHOT_LOOK[faction], angle: Math.PI / 2 };
            const hitPlaces = orderPlaces(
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
              order === "scan" ||
              order === "flare" ||
              order === "rangingShot" ||
              order === "tripwire"
                ? "scan"
                : order === "barrage" || order === "orbitalLance"
                  ? "shell"
                  : order === "emp" || order === "blackout"
                    ? "emp"
                    : order === "overcharge" ||
                        order === "allIn" ||
                        order === "holdTheLine" ||
                        order === "rigged" ||
                        order === "rerun"
                      ? "charge"
                      : null;
            if (!kind) break;
            for (const place of hitPlaces) {
              const [side, at] = place.split("-") as [Side, string];
              // Lanes show whole; a mech shows only if the player can see it.
              if (
                e.target.kind === "mech" &&
                !isSeen(side, Number(at) as SlotIndex)
              ) {
                continue;
              }
              added.push({ id: id(), kind, place });
              const box = boxOf(place);
              if (!box) continue;
              if (order === "barrage") {
                show?.shell(box, ORDER_MS, SHOT_LOOK.brass);
              } else if (order === "orbitalLance") {
                show?.lance(box, SHOT_LOOK.overwatch);
                sound("lance");
              } else if (kind === "emp") {
                show?.jam(box, JAM_COLOR);
              } else if (kind === "charge") {
                show?.slam(box, SHOT_LOOK[faction].color, false);
              }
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
            sound("repair");
            break;
          }
          case "blocked":
            sound("blocked");
            text = {
              id: id(),
              text:
                e.side === "player"
                  ? "Something is in the way! Shot spent"
                  : "They ran into a mech they couldn't see",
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
            const a = centre(placeKey(e.side, e.from));
            const b = centre(placeKey(otherSide(e.side), e.to));
            const shooter = before.sides[e.side].board[e.from];
            const faction = shooter ? UNITS[shooter.unit].faction : "neutral";
            const look = SHOT_LOOK[faction];
            const angle = a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
            incoming.current = { look, angle };
            if (a && b) {
              show?.shot(a, b, look, FLIGHT_MS, weightOf(e.damage));
            }
            recoil(el(placeKey(e.side, e.from)), angle);
            sound(FIRE_SOUND[faction]);
            break;
          }
          case "hit": {
            const place = placeKey(e.side, e.slot);
            const weight = land(place, e.damage);
            added.push({
              id: id(),
              kind: "hit",
              place,
              amount: e.damage,
              weight,
            });
            sound(e.damage > 0 ? "hit" : "shield", { weight });
            break;
          }
          case "walkerHit": {
            const place = placeKey(e.side, "walker");
            const weight = land(place, e.damage);
            added.push({
              id: id(),
              kind: "hit",
              place,
              amount: e.damage,
              weight,
            });
            sound(isFinish ? "finish" : "walkerHit", { weight });
            if (e.side === "player") {
              const flash = { id: id(), weight };
              setHurt(flash);
              later(
                () => setHurt((h) => (h?.id === flash.id ? null : h)),
                FX_MS
              );
            }
            if (isFinish && isLive) {
              // The last blow: the board leans in and time drags.
              const at = centre(place);
              show?.setSpeed(0.32);
              if (at) leanIn(frameRef.current, at.x, at.y);
            }
            break;
          }
          case "win":
            stage.current?.setSpeed(1);
            break;
          case "overdrive": {
            const going = { id: id(), side: e.side, faction: e.faction };
            setMoment(going);
            later(
              () => setMoment((m) => (m?.id === going.id ? null : m)),
              MOMENT_MS
            );
            if (isLive) {
              later(() => jolt(frameRef.current, 3), MOMENT_SLAM_MS);
            }
            incoming.current = {
              look: SHOT_LOOK[e.faction],
              angle: Math.PI / 2,
              overdrive: e.faction,
            };
            sound("overdrive");
            break;
          }
          case "overdriveReady": {
            const whose = e.side === "player" ? "Your" : "Their";
            text = {
              id: id(),
              text: `${whose} ${OVERDRIVES[e.faction].name} is ready`,
              tone: e.side,
              isOverdrive: true,
            };
            readyAt.current = performance.now();
            sound("overdriveReady");
            break;
          }
          case "rearm": {
            // Redline, or a Ripsaw's kill: it may fire again, so it flares.
            const place = placeKey(e.side, e.slot);
            added.push({ id: id(), kind: "charge", place });
            const box = boxOf(place);
            const look = incoming.current?.look ?? SHOT_LOOK.rattlers;
            if (box) show?.slam(box, look.color, true);
            sound("charge");
            break;
          }
          case "recall": {
            // Getaway: it lifts off the board and back to the hand.
            const place = placeKey(e.side, e.slot);
            const box = boxOf(place);
            const color = SHOT_LOOK[after.sides[e.side].faction ?? "neutral"];
            if (box) show?.slam(box, color.color, false);
            sound("pick");
            break;
          }
          case "recover": {
            text = {
              id: id(),
              text: `${cardDef(e.card.unit).name} is back`,
              tone: e.side,
            };
            sound("pick");
            break;
          }
          case "tripwire": {
            // It goes off under the shooter, before the shot.
            const place = placeKey(otherSide(e.side), e.slot);
            const box = boxOf(place);
            incoming.current = {
              look: SHOT_LOOK.overwatch,
              angle: Math.PI / 2,
            };
            if (box) show?.slam(box, SHOT_LOOK.overwatch.color, true);
            text = { id: id(), text: "Tripwire!", tone: e.side };
            sound("shell");
            break;
          }
          case "rigBlast": {
            const box = boxOf(placeKey(e.side, e.slot));
            incoming.current = { look: SHOT_LOOK.quiet, angle: -Math.PI / 2 };
            if (box) show?.slam(box, SHOT_LOOK.quiet.color, true);
            if (isLive) jolt(frameRef.current, 2);
            text = { id: id(), text: "It was rigged!", tone: e.side };
            sound("shell");
            break;
          }
          case "turncoat": {
            // Their own gun, turned on their own side.
            const from = placeKey(e.side, e.from);
            const to = placeKey(e.side, e.to);
            const l = line(from, to, e.side === "player", "attack");
            if (l) addedLines.push(l);
            added.push({ id: id(), kind: "fire", place: from });
            const a = centre(from);
            const b = centre(to);
            const shooter = before.sides[e.side].board[e.from];
            const faction = shooter ? UNITS[shooter.unit].faction : "neutral";
            const look = SHOT_LOOK[faction];
            const angle = a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
            incoming.current = { look, angle };
            if (a && b) {
              show?.shot(a, b, look, FLIGHT_MS, weightOf(e.damage, chain));
            }
            recoil(el(from), angle);
            sound(FIRE_SOUND[faction]);
            break;
          }
          case "vanish": {
            // Lights Out: its light goes, one after another.
            const place = placeKey(e.side, e.slot);
            added.push({ id: id(), kind: "fade", place });
            const box = boxOf(place);
            if (box) show?.jam(box, SHOT_LOOK.quiet.color);
            sound("fade");
            break;
          }
          case "reveal":
            added.push({
              id: id(),
              kind: "reveal",
              place: placeKey(e.side, e.slot),
            });
            if (incoming.current?.overdrive === "overwatch") {
              const box = boxOf(placeKey(e.side, e.slot));
              if (box) show?.slam(box, SHOT_LOOK.overwatch.color, false);
            }
            sound("flip");
            break;
          case "fade":
            // Fade (the Quiet): the card turns face-down again.
            added.push({
              id: id(),
              kind: "fade",
              place: placeKey(e.side, e.slot),
            });
            sound("fade");
            break;
          case "destroy": {
            const place = placeKey(e.side, e.slot);
            const shot = incoming.current;
            const killer = shooterOf(shot?.look);
            const how =
              shot?.overdrive === "brass"
                ? "crush"
                : pickWreck(killer, nextId.current, wrecked.current);
            wrecked.current = nextWrecks(wrecked.current, how);
            added.push({
              id: id(),
              kind: "destroy",
              place,
              unit: e.unit,
              how,
              angle: shot?.angle ?? Math.PI / 2,
            });
            const box = boxOf(place);
            const weight = weightOf(UNITS[e.unit].cost, chain);
            if (box) {
              // Lit by whatever did it.
              const look =
                SHOT_LOOK[
                  killer === "neutral" ? UNITS[e.unit].faction : killer
                ];
              show?.wreck(box, look, weight, how);
            }
            if (isLive) jolt(frameRef.current, weight);
            sound("wreck", { weight });
            break;
          }
          case "deploy": {
            const place = placeKey(e.side, e.slot);
            added.push({ id: id(), kind: "deploy", place });
            const seen = seenAfter.sides[e.side].board[e.slot];
            // An unseen mech lands without a sound.
            if (!seen) break;
            // Its cost is on its back, so its weight gives nothing away.
            const cost = isHidden(seen) ? seen.cost : UNITS[seen.unit].cost;
            const isHeavy = cost >= 4;
            // Its side's way, not its own: that would give it away.
            const lands = after.sides[e.side].faction ?? "neutral";
            // Where it will be, not where it is on the way down.
            const box = boxOf(place);
            slamDown(el(place), isHeavy, lands);
            const color = SHOT_LOOK[lands];
            later(
              () => {
                if (box) show?.slam(box, color.color, isHeavy);
                if (isLive && isHeavy) jolt(frameRef.current, 2);
              },
              isHeavy ? SLAM_MS.heavy : SLAM_MS.light
            );
            sound("deploy", { weight: cost >= 5 ? 3 : isHeavy ? 2 : 1 });
            break;
          }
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
            sound("step");
            break;
          }
          case "turnStart":
            incoming.current = null;
            sound(e.side === "player" ? "turnYours" : "turnTheirs");
            // An Overdrive that just became ready is the bigger news.
            if (performance.now() - readyAt.current < READY_HOLD_MS) break;
            text = {
              id: id(),
              text: e.side === "player" ? "Your turn" : "Enemy turn",
              tone: e.side,
            };
            break;
          case "reshuffle":
            text = {
              id: id(),
              text: `${e.side === "player" ? "Your" : "Their"} used cards go back in`,
              tone: e.side,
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
      // The chain's link is named where, and when, it paid off.
      const isLinkBeat =
        made &&
        events.some(
          (e) =>
            (made.isOnPlay && e.type === "order") ||
            ((e.type === "hit" || e.type === "deploy") &&
              e.side === made.at.side &&
              e.slot === made.at.slot) ||
            (e.type === "walkerHit" &&
              made.at.slot === "walker" &&
              e.side === made.at.side)
        );
      if (made && isLinkBeat && !isQuick) {
        const at = centre(placeKey(made.at.side, made.at.slot));
        if (at) {
          const burst: LinkBurst = {
            id: id(),
            ...at,
            name: LINK_NAMES[made.id],
            count: made.count,
            width: frameRef.current?.offsetWidth ?? 0,
          };
          setLink(burst);
          later(() => setLink((l) => (l?.id === burst.id ? null : l)), LINK_MS);
          show?.link(at, linkColor(made.count), made.count);
        }
        sound("link", { step: made.count });
      }
      // Reduced motion keeps every line and glow (so who hit what still
      // reads); the CSS turns their motion into a plain fade.
      if (isQuick) {
        // Fast-forward: keep the numbers, skip the lines and banners.
        addedLines.length = 0;
        // Said once a battle, so it is said at any speed.
        if (!text?.isOverdrive) text = null;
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
    [boxOf, centre, isReduced, later, stage]
  );

  /** Plays what's left of the last action's beats at once. */
  const finishBeats = useCallback(() => {
    const rest = pending.current;
    pending.current = [];
    for (const beat of rest) {
      window.clearTimeout(beat.timer);
      beat.run();
    }
  }, []);

  const play = useCallback(
    (action: Action, isFastForward = false) => {
      // An Overdrive plays in full at any speed; a tap skips it.
      const isOverdrive = action.type === "overdrive";
      const isQuick = isFastForward && !isOverdrive;
      // A double tap can land after the state moved on: ignore stale moves.
      if (!isLegal(battleRef.current, action)) return battleRef.current;
      // Never make the player wait: a new move finishes the last one's beats.
      finishBeats();
      const before = battleRef.current;
      const result = apply(before, action);
      const read = readAction(chainRef.current, before, action, result.events);
      chainRef.current = read.chain;
      setBestChain(read.chain.best);
      const taken = hitsTaken(before, result.events);
      if (taken.length > 0) setHits((h) => [...h, ...taken]);
      const blow = finalBlow(before, result.events);
      if (blow) {
        lastBlow.current = blow;
        onBlow?.(blow);
      }
      battleRef.current = result.state;
      setBattle(result.state);
      const shooter =
        action.type === "attack"
          ? before.sides[before.active].board[action.from]
          : null;
      const beats = choreograph(result.events, {
        isInstant: isQuick,
        isDrones: !!shooter && !!UNITS[shooter.unit].pattern?.remote,
      });
      const isFinish = result.state.winner !== null;
      const run = (beat: Beat) =>
        playBeat(
          beat.events,
          isQuick,
          before,
          result.state,
          read.link,
          isFinish
        );
      const length = beatsLength(beats);
      hadBeats.current = length > 0;
      if (length > 0) {
        // The commander reacts when it lands, not when it leaves.
        const landsAt = beats.findIndex((b) =>
          b.events.some((e) => e.type === "hit" || e.type === "walkerHit")
        );
        let held = holdsBefore(before, beats);
        setIsSettled(false);
        const pace =
          isQuickEnemy && before.active === "enemy" && !isOverdrive
            ? BEAT_PACE
            : 1;
        const reactAt = isOverdrive ? 1 : Math.max(0, landsAt);
        beats.forEach((beat, i) => {
          const runBeat = () => {
            held = holdsAfter(held, beat);
            const isLast = i === beats.length - 1;
            setHolds(isLast ? NO_HOLDS : held);
            run(beat);
            if (i === reactAt) {
              reactToEvents(result.events, result.state, isQuick);
            }
            if (isLast) setIsSettled(true);
          };
          if (beat.at === 0) return runBeat();
          pending.current.push({
            timer: window.setTimeout(() => {
              pending.current.shift();
              runBeat();
            }, beat.at * pace),
            run: runBeat,
          });
        });
      } else {
        beats.forEach(run);
        reactToEvents(result.events, result.state, isQuick);
      }
      return result.state;
    },
    [finishBeats, isQuickEnemy, onBlow, playBeat, reactToEvents]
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
    if (isPaused || !isSettled) return;
    const pace = isQuickEnemy ? QUICK_PACE : 1;
    const step = hadBeats.current ? AI_AFTER_BEATS_MS : AI_STEP_MS;
    const delay = isFast
      ? AI_FAST_MS
      : (enemyTurnStart.current ? AI_FIRST_MS : step) * pace;
    let held = 0;
    const timer = window.setTimeout(() => {
      enemyTurnStart.current = false;
      const state = battleRef.current;
      if (state.active !== "enemy" || state.winner) return;
      // The commander plays as sharply as they do; with no commander
      // (an old test path) the plain AI moves.
      const brain = pilot ?? commander;
      const move = brain
        ? commanderMove(state, brain)
        : chooseAction(publicView(state, "enemy"));
      // Their face may slip first: the move waits a beat for it.
      const beat = tellBefore(
        state,
        move,
        isFast ? "fast" : isQuickEnemy ? "quick" : "normal"
      );
      if (beat) held = window.setTimeout(() => play(move, isFast), beat);
      else play(move, isFast);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(held);
    };
  }, [
    battle,
    isEnemyTurn,
    isPaused,
    isFast,
    isQuickEnemy,
    isSettled,
    play,
    commander,
    pilot,
    tellBefore,
  ]);

  /** Their Walker is down: it blows apart before the scene takes over. */
  const hasFoe = commander !== null || pilot !== null;
  const isBlast = shown.winner === "player" && hasFoe;
  const isBossBlast = isBlast && !!commander?.isBoss;
  /** The loser's pilot gets out first; no scene without an opponent. */
  const hasFall = hasFoe && !isReduced;
  const [isFallDone, setIsFallDone] = useState(false);
  const handleFallDone = useCallback(() => setIsFallDone(true), []);
  useEffect(() => {
    if (!shown.winner) return;
    const { winner, seed, sides } = shown;
    const timer = window.setTimeout(
      () => {
        if (hasFall) {
          const seen = loadSeen();
          const next = pickFall(
            {
              winner: sides[winner].faction,
              blow: lastBlow.current,
              isBoss: isBossBlast,
              seed,
            },
            seen
          );
          saveSeen(nextSeen(seen, next));
          setFall(next);
        }
        setIsFallDue(true);
      },
      hasFall ? FALL_DELAY_MS : END_DELAY_MS
    );
    return () => window.clearTimeout(timer);
  }, [shown, hasFall, isBossBlast]);
  const showEnd = isFallDue && (isFallDone || !hasFall);

  const targets = useMemo(
    () => targetsFor(battle, selection),
    [battle, selection]
  );
  const actions = useMemo(() => legalActions(battle), [battle]);
  const view = useMemo(() => publicView(shown, "player"), [shown]);
  const isPlayerTurn = battle.active === "player" && !battle.winner;
  const canGun = isPlayerTurn && actions.some((a) => a.type === "gun");
  /** Your mechs that can still act: fire, or step (Legs). */
  const readySlots = new Set(
    actions.flatMap((a) =>
      a.type === "attack" || a.type === "move" ? [a.from] : []
    )
  );
  /** The cards in hand with a legal play right now. */
  const playable = new Set(
    actions.flatMap((a) =>
      a.type === "deploy" || a.type === "order" ? [a.card] : []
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
  const isOverdriveAim = selection?.kind === "overdrive" && targets.size > 0;
  const isAiming =
    selection?.kind === "mech" ||
    selection?.kind === "gun" ||
    isOrderAim ||
    isOverdriveAim;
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

  /** Tapped once it reads its rule; one with no target goes on the second. */
  const handleOverdrive = (side: Side) => {
    if (isEnemyTurn) return setFastRound(battle.round);
    if (selection?.kind !== "overdrive" || selection.side !== side) {
      return setSelection({ kind: "overdrive", side });
    }
    setSelection(null);
    const use = actions.find(
      (a) => a.type === "overdrive" && a.lane === undefined
    );
    if (side === "player" && use) play(use);
  };

  const handleSkipMoment = () => {
    setMoment(null);
    finishBeats();
  };

  /**
   * The faction a side's cards look like: its own, or for a side playing
   * without a trait (a drill, 0.16.0) its commander's, so the backs and
   * frames still wear their colours. Looks only: no trait comes with it.
   */
  const lookOf = (side: Side): FactionId | null =>
    battle.sides[side].faction ??
    (side === "enemy" ? (commander?.faction ?? null) : null);

  const yours = `you-${lookOf("player") ?? "brass"}` as const;
  /** Whose Walker fell, for the scene of it. */
  const foeId = pilot?.who ?? commander?.id;
  const foeStage = pilot?.stage;
  const fallen = foeId && battle.winner === "player" ? foeId : yours;
  /** Half gone: its Overdrive is ready, and so is the picture for it. */
  const isHalf = [battle.sides.enemy, battle.sides.player].some((s) =>
    isOverdriveHull(s.walker, s.walkerMax)
  );
  useEffect(() => {
    if (!isHalf) return;
    const whose = [[yours, ownStage] as const];
    const all = foeId ? [...whose, [foeId, foeStage] as const] : whose;
    for (const [who, stage] of all)
      for (const isLit of [true, false])
        new window.Image().src = stageArt(who, isLit, stage);
  }, [isHalf, foeId, foeStage, yours, ownStage]);
  /** Once either is in trouble, its last pictures are fetched. */
  const isClosing =
    hasFall &&
    [battle.sides.enemy, battle.sides.player].some(
      (s) => damageLevel(s.walker, s.walkerMax) >= 2
    );
  useEffect(() => {
    if (!isClosing || !foeId) return;
    for (const src of [
      ...fallPictures(foeId, foeStage),
      ...fallPictures(yours, ownStage),
    ])
      new window.Image().src = src;
    import("../cinema/falls/openFall").catch(() => undefined);
  }, [isClosing, foeId, foeStage, yours, ownStage]);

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
          overdrive={view.sides[side].overdrive}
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

  /** Where what's being dragged may land, by place. */
  const [aimFrom, setAimFrom] = useState<Point | null>(null);
  const dropTargets = useRef<ReadonlyMap<PlaceKey, TargetOption>>(new Map());
  const ghost = useRef<DragGhostHandle>(null);

  /** The legal place under a point, with a little grace round its edges. */
  const placeUnder = (x: number, y: number): PlaceKey | null => {
    let best: { key: PlaceKey; far: number } | null = null;
    for (const key of dropTargets.current.keys()) {
      const r = places.current.get(key)?.getBoundingClientRect();
      if (!r) continue;
      const far = Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom);
      if (far <= DROP_GRACE_PX && (!best || far < best.far)) {
        best = { key, far };
      }
    }
    return best?.key ?? null;
  };

  const { drag, begin } = useDrag<DragItem>({
    onStart: (item) => {
      const options = targetsFor(battleRef.current, item);
      if (item.kind === "mech" && options.size === 0) return false;
      dropTargets.current = options;
      setSelection(item);
      const r =
        item.kind === "mech" &&
        places.current
          .get(placeKey("player", item.slot))
          ?.getBoundingClientRect();
      setAimFrom(
        r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
      );
      playSound("pick");
      return true;
    },
    onMove: (_item, x, y) => {
      const key = placeUnder(x, y);
      setHovered(key);
      const r = key && places.current.get(key)?.getBoundingClientRect();
      // A shot's line locks on to what it may hit.
      ghost.current?.move(
        x,
        y,
        r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
      );
    },
    onDrop: (item, x, y, isCancelled) => {
      const key = isCancelled ? null : placeUnder(x, y);
      const target = key && dropTargets.current.get(key);
      setHovered(null);
      setSelection(null);
      if (target) play(target.action);
    },
  });
  const draggedCard =
    drag?.item.kind === "card"
      ? player.hand.find(
          (c) => drag.item.kind === "card" && c.uid === drag.item.uid
        )
      : undefined;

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
        const own = side === "player" ? shown.sides.player.board[slot] : null;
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
            atk={
              seen && !isHidden(seen) ? attackNow(view, side, seen) : undefined
            }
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
            isHovered={hovered === key}
            onPress={
              ownReady
                ? (event) => begin({ kind: "mech", slot }, event)
                : undefined
            }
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
      <SideFactionProvider value={lookOf(side)}>
        <PaintProvider
          value={side === "player" ? ownPaint : (pilot?.paint ?? null)}
        >
          <div
            data-testid={`hp-half-${side}`}
            className={`relative flex min-h-0 flex-[2] flex-col ${rowGap} ${neonOf(side)} ${side === "player" ? ownColours : (pilot?.look ?? "")}`}
          >
            {renderRow(side, rows[0])}
            {renderRow(side, rows[1])}
            {view.sides[otherSide(side)].wires.length > 0 && (
              <div
                className={`pointer-events-none absolute inset-0 z-20 flex ${rowGap}`}
              >
                {FRONT.map((_slot, lane) => (
                  <span key={lane} className="relative min-w-0 flex-1">
                    {view.sides[otherSide(side)].wires.includes(
                      lane as Lane
                    ) && <Wire testId={`hp-wired-${lane}`} />}
                  </span>
                ))}
              </div>
            )}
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
      </SideFactionProvider>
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
  const ownLeaderFace = ownLeader && (
    // Wider than its tile and sunk below it, so the head fills the tile
    // and the bob never shows a gap.
    <span className="absolute -bottom-3 left-1/2 block w-[150%] -translate-x-1/2">
      <span className="hp-bob block">
        <Portrait id={ownLeader.id} className="block w-full brightness-150" />
      </span>
    </span>
  );
  const isOwnReady = view.sides.player.overdrive === "ready";
  const isOwnOverdriveOpen =
    selection?.kind === "overdrive" && selection.side === "player";
  const enemyWalkerTarget = targets.get(placeKey("enemy", "walker"));
  const ownWalkerTarget = targets.get(placeKey("player", "walker"));

  const enemyCounts = puzzle ? (
    <span
      data-testid="hp-puzzle-name"
      className={`${DISPLAY} truncate leading-tight font-semibold text-[#98a2b0] ${
        isRoomy ? "text-lg" : "text-[15px]"
      }`}
    >
      {puzzle.name}
    </span>
  ) : (
    <span
      className={`${DISPLAY} truncate leading-tight font-semibold text-[#98a2b0] ${
        isRoomy ? "text-lg" : "text-[15px]"
      }`}
    >
      {isTraining && (
        <span data-testid="hp-battle-training" className="text-white">
          {"Training · "}
        </span>
      )}
      Deck {enemy.deckCount} · Hand {enemy.handCount}
      {enemy.traps > 0 && (
        <span data-testid="hp-enemy-traps" className="text-white">
          {` · ${enemy.traps} ${enemy.traps === 1 ? "trap" : "traps"}`}
        </span>
      )}
    </span>
  );

  const exitButton = puzzle && (
    <button
      type="button"
      data-testid="hp-puzzle-exit"
      aria-label="Back to the map"
      onClick={(event) => {
        event.stopPropagation();
        puzzle.onExit();
      }}
      className={`${GHOST_BUTTON} flex shrink-0 items-center justify-center ${
        isRoomy ? "size-14 text-2xl" : "size-11 text-lg"
      }`}
    >
      ✕
    </button>
  );

  const pauseButton = onPause && (
    <button
      type="button"
      data-testid="hp-pause"
      aria-label="Pause"
      onClick={(event) => {
        event.stopPropagation();
        onPause();
      }}
      className={`${GHOST_BUTTON} flex shrink-0 items-center justify-center ${
        isRoomy ? "size-14" : "size-11"
      }`}
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={isRoomy ? "size-6" : "size-5"}
      >
        <path d="M3.5 2h3v12h-3zM9.5 2h3v12h-3z" fill="currentColor" />
      </svg>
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
          tell={tell}
          isBig={isRoomy}
        />
      )}
      {pilot && (
        <span
          data-testid="hp-pilot-chip"
          className={`flex shrink-0 items-center justify-center rounded-[4px] border border-[#262b33] bg-black/70 ${neonOf("enemy")} ${
            isRoomy ? "h-[5.5rem] w-[4.5rem]" : "h-[4.25rem] w-[3.25rem]"
          }`}
        >
          <RankBadge
            rank={pilot.rank}
            isLabelled
            className={isRoomy ? "size-[4.25rem]" : "size-12"}
          />
        </span>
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
          trait={
            <>
              {enemy.faction && enemy.overdrive === "ready" && (
                <OverdriveTab
                  faction={enemy.faction}
                  isOpen={
                    selection?.kind === "overdrive" &&
                    selection.side === "enemy"
                  }
                  isBig={isRoomy}
                  onTap={() => handleOverdrive("enemy")}
                />
              )}
              {enemyTrait.badge}
            </>
          }
          panel={enemyTrait.panel}
          placeRef={placeRef(placeKey("enemy", "walker"))}
          testId="hp-walker-enemy"
          isHovered={hovered === placeKey("enemy", "walker")}
          isBig={isRoomy}
        />
        {isBlast && <WalkerBlast isBig={isBossBlast} />}
      </div>
      {pauseButton}
      {exitButton}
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
          className={`absolute top-1/2 h-px -translate-y-1/2 bg-white shadow-[0_0_14px_2px_rgba(255,255,255,.45)] ${isWide || isSide ? "inset-x-0" : "-inset-x-3"}`}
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
            <SideFactionProvider value={lookOf(played.side)}>
              <PlayedOrder
                order={played.card.unit}
                side={played.side}
                faction={lookOf(played.side)}
              />
            </SideFactionProvider>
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
      label={isSide ? "You" : "Your Walker"}
      hull={shown.sides.player.walker}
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
            className={`relative shrink-0 overflow-hidden rounded-[4px] ${
              isRoomy
                ? isOwnReady
                  ? "size-14"
                  : "h-14 w-11"
                : isOwnReady
                  ? "size-11"
                  : "h-11 w-[34px]"
            } ${PORTRAIT_TILE[ownLeader.id]}`}
          >
            {ownLeaderFace}
          </span>
        )
      }
      overdrive={
        player.faction &&
        isOwnReady && (
          <OverdriveTile
            faction={player.faction}
            isSelected={isOwnOverdriveOpen}
            isArmed={
              isOwnOverdriveOpen &&
              actions.some(
                (a) => a.type === "overdrive" && a.lane === undefined
              )
            }
            isBig={isRoomy}
            onTap={() => handleOverdrive("player")}
          >
            {ownLeaderFace}
          </OverdriveTile>
        )
      }
      preview={ownWalkerTarget?.preview ?? null}
      fx={fxFor(placeKey("player", "walker"))}
      onTap={handleOwnWalker}
      placeRef={placeRef(placeKey("player", "walker"))}
      testId="hp-walker-player"
      isHovered={hovered === placeKey("player", "walker")}
      isBig={isRoomy}
    />
  );

  const endTurn = puzzle ? (
    <button
      type="button"
      data-testid="hp-puzzle-reset"
      // Nothing played yet, or it's won: nothing to start over.
      disabled={battle === initial || battle.winner !== null}
      onClick={(event) => {
        event.stopPropagation();
        puzzle.onReset();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} shrink-0 bg-black/60 leading-none disabled:border-[#262b33] disabled:text-[#98a2b0] ${
        isRoomy ? "h-[5.5rem] w-44 text-[30px]" : "h-14 w-[6.5rem] text-[22px]"
      }`}
    >
      Start over
    </button>
  ) : (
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
      : infoLine(battle, selection, targets, !!puzzle);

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
      className={`relative z-20 line-clamp-2 shrink-0 text-pretty [text-shadow:0_0_8px_#000,0_0_3px_#000] ${
        isRoomy ? "h-12 text-base leading-6" : "h-10 text-[13px] leading-5"
      }`}
    >
      {infoText}
    </p>
  );

  const hand = (
    <SideFactionProvider value={lookOf("player")}>
      <PaintProvider value={ownPaint}>
        <Hand
          className={ownColours}
          cards={player.hand}
          power={player.power}
          turn={player}
          playable={playable}
          selectedUid={selection?.kind === "card" ? selection.uid : null}
          isPlayerTurn={isPlayerTurn}
          onTap={handleCard}
          onPress={(uid, event) => begin({ kind: "card", uid }, event)}
          draggedUid={draggedCard?.uid ?? null}
          layout={layout}
        />
      </PaintProvider>
    </SideFactionProvider>
  );

  const bannerEl = banner && (
    <div
      key={`banner-${banner.id}`}
      className={`pointer-events-none absolute top-[36%] z-40 ${isWide || isSide ? "inset-x-0" : "-inset-x-3"} ${
        banner.tone === "warn" ? "" : neonOf(banner.tone)
      }`}
    >
      <span
        className={`hp-banner ${DISPLAY} block bg-black/85 px-4 py-3 text-center leading-none font-bold ${
          banner.tone === "warn"
            ? `text-white ${isRoomy ? "text-4xl" : "text-[26px]"}`
            : `${NEON_TEXT} ${
                // An Overdrive's news is a whole sentence (0.30.0).
                banner.isOverdrive
                  ? isRoomy
                    ? "text-5xl"
                    : "text-[34px]"
                  : isRoomy
                    ? "text-6xl"
                    : "text-[44px]"
              }`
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
      <Arena
        foe={commander?.id ?? null}
        foeNeon={neonOf("enemy")}
        faction={lookOf("player") ?? "brass"}
        stage={ownStage}
        isOwnHit={!!hurt}
        foeDamage={damageLevel(enemy.walker, enemy.walkerMax)}
        ownDamage={damageLevel(shown.sides.player.walker, player.walkerMax)}
        isFoeHit={fxFor(placeKey("enemy", "walker")).some(
          (f) => f.kind === "hit"
        )}
      />
      {pilot && (
        <PilotArena
          pilot={pilot}
          damage={damageLevel(enemy.walker, enemy.walkerMax)}
          isHit={fxFor(placeKey("enemy", "walker")).some(
            (f) => f.kind === "hit"
          )}
        />
      )}
      <div
        ref={frameRef}
        className={`relative flex h-full w-full ${
          isSide
            ? "max-w-[1000px] flex-row gap-3"
            : isWide
              ? "max-w-[1400px] flex-row gap-6"
              : isRoomy
                ? "max-w-[860px] flex-col gap-2.5"
                : "max-w-[560px] flex-col gap-2"
        } ${isBlast ? "hp-quake" : ""}`}
      >
        {isSide ? (
          <>
            <div className="relative flex min-w-0 flex-1 flex-col">
              {board}
              {bannerEl}
            </div>
            <div
              data-testid="hp-side"
              className="flex w-[46%] max-w-[26rem] shrink-0 flex-col justify-between gap-1"
            >
              {topBar}
              {speechLane}
              {info}
              {hand}
              <div className="flex items-start gap-2">
                {ownWalker}
                {endTurn}
              </div>
            </div>
          </>
        ) : isWide ? (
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
              isTrail={!isReduced}
            />
          ))}
        </svg>
        {/* safe-area-ok: sparks and light over the board, nothing touchable */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full"
        />
        {link && <ChainBurst key={`link-${link.id}`} burst={link} />}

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

        {!isWide && !isSide && bannerEl}
      </div>

      {hurt && (
        // safe-area-ok: a red flash round the screen's edge, nothing touchable
        <div
          key={`hurt-${hurt.id}`}
          aria-hidden="true"
          className={`hp-hurt pointer-events-none fixed inset-0 z-40 ${
            hurt.weight === 1
              ? "shadow-[inset_0_0_50px_rgba(255,30,60,.55)]"
              : "shadow-[inset_0_0_110px_rgba(255,30,60,.85)]"
          }`}
        />
      )}
      {moment && (
        <OverdriveMoment
          key={`overdrive-${moment.id}`}
          faction={moment.faction}
          who={
            moment.side === "player"
              ? yours
              : (foeId ?? `them-${moment.faction}`)
          }
          stage={moment.side === "player" ? ownStage : foeStage}
          isMirrored={moment.side === "enemy"}
          owner={
            moment.side === "player"
              ? "Your Walker"
              : commander
                ? surnameOf(commander)
                : enemyName
          }
          onSkip={handleSkipMoment}
        />
      )}
      {drag && (
        <SideFactionProvider value={lookOf("player")}>
          <PaintProvider value={ownPaint}>
            <DragGhost
              ref={ghost}
              start={drag}
              card={draggedCard?.unit ?? null}
              from={aimFrom}
              cardWidth={isRoomy ? "w-28" : "w-[88px]"}
              className={ownColours}
            />
          </PaintProvider>
        </SideFactionProvider>
      )}

      {battle.winner && isFallDue && !showEnd && (
        <WalkerFall
          fall={fall}
          who={fallen}
          stage={battle.winner === "enemy" ? ownStage : foeStage}
          trophy={battle.winner === "enemy" ? ownTrophy : pilot?.trophy}
          neon={neonOf(battle.winner === "player" ? "enemy" : "player")}
          onDone={handleFallDone}
        />
      )}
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
          bestChain={bestChain}
          onAgain={isRematch ? onAgain : undefined}
        />
      )}
      {battle.winner && showEnd && !(isBlast && commander) && (
        <EndOverlay
          winner={battle.winner}
          rounds={battle.round}
          enemyName={enemyName}
          doneLabel={doneLabel}
          onDone={() => onDone(battle)}
          commander={commander}
          gloat={commander ? victoryLine(commander.id, battle.seed) : null}
          picture={
            pilot && (
              <PilotPoster pilot={pilot} isDown={battle.winner === "player"} />
            )
          }
          hits={biggestHits(hits)}
          isExplained={isExplained}
          onRetryTurn={onRetryTurn}
          bestChain={bestChain}
          onAgain={onAgain}
          againLabel={isRematch ? "Rematch" : "Again"}
        />
      )}
    </div>
  );
}
