"use client";

import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { chooseAction } from "@/lib/hardpoint/battle/ai";
import {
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
  type ChainState,
  LINK_NAMES,
  type Link,
  newChain,
  readAction,
} from "@/lib/hardpoint/battle/chain";
import {
  type BattleLog,
  NO_LOG,
  logMove,
} from "@/lib/hardpoint/battle/battleLog";
import { apply, isLegal, legalActions } from "@/lib/hardpoint/battle/engine";
import {
  isOverdriveHull,
  OVERDRIVES,
  overdriveCountdown,
  overdriveHullOf,
} from "@/lib/hardpoint/battle/overdrive";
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
import { type Trigger, victoryLine } from "@/lib/hardpoint/commander/chatter";
import {
  type Commander,
  leaderOf,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import {
  type Blow,
  type Rival,
  finalBlow,
} from "@/lib/hardpoint/commander/rivals";
import { attackNow, gunNow } from "@/lib/hardpoint/battle/combo";
import { commanderMove } from "@/lib/hardpoint/match";
import { fallArt, type PaintId, stageArt } from "../art/art";
import { DOOMS } from "../cinema/doom/scenes";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import { cueScore } from "../audio/scoreCues";
import { type BattleSound, playSound } from "../audio/sound";
import CommanderChip from "../commander/CommanderChip";
import CommanderDefeat, { type NextFight } from "../commander/CommanderDefeat";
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
import ChainBurst, { linkColor } from "./ChainBurst";
import DragGhost, { type DragGhostHandle } from "./DragGhost";
import EndOverlay from "./EndOverlay";
import { type FallId, loadSeen, nextSeen, pickFall, saveSeen } from "./falls";
import WalkerFall from "./WalkerFall";
import { biggestHits, hitsTaken } from "@/lib/hardpoint/battle/hitLog";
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
  overdriveReadyBanner,
  turnBanner,
  PLAYED_MS,
  type PlayedCard,
  type SlideFrom,
} from "./fx";
import Hand from "./Hand";
import { infoLine, isLongLine, playedLine } from "./infoLine";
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
import OverdriveButton, {
  CONFIRM_GUARD_MS,
  type OverdriveButtonState,
} from "./OverdriveButton";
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

export interface BattleProps {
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
  /** What you call it (0.58.2: it is called that in battle too). */
  ownName?: string;
  /** Your faction's prestige marks (0.21.0), on your Walker. */
  marks?: number;
  /** Fight it again from the loss card (a drill, 0.18.0). */
  onAgain?: () => void;
  /** A lost battle goes back to its worst turn (0.49.0; never ranked). */
  onRetryTurn?: () => void;
  /** The round that turn was in. */
  retryRound?: number;
  /** "What hit you" is open on a loss (training, 0.49.0). */
  isExplained?: boolean;
  /** A training fight: the top bar says so (0.52.0). */
  isTraining?: boolean;
  /** Any other mode the top bar names ("Scrapyard", 0.90.0). */
  modeTag?: string;
  /** That button fights the commander again (Practice): win or lose. */
  isRematch?: boolean;
  /** Their poker face may slip (0.27.0; never in a drill). */
  hasTells?: boolean;
  /** What they remember of your last battle (0.27.0). */
  rival?: Rival;
  /** How often you have beaten them before (0.59.0: new last words). */
  beaten?: number;
  /** How often they have beaten you before (0.62.0: new parting shots). */
  lost?: number;
  /** An ordinary ranked win: the rank, and the next fight (0.59.0). */
  nextFight?: NextFight | null;
  /** What ended the battle, the moment it ends (0.27.0). */
  onBlow?: (blow: Blow) => void;
  /** What the battle remembers so far (0.60.0): restored from the save... */
  log?: BattleLog;
  /** ...and reported whenever it changes. */
  onLog?: (log: BattleLog) => void;
  /**
   * A puzzle (0.34.0): one turn and no more. "Start over" takes End turn's
   * place and the way back to the map takes the pause button's.
   */
  puzzle?: {
    name: string;
    onReset: () => void;
    onExit: () => void;
    /** One move back (0.89.0); absent, no Undo. */
    onUndo?: () => void;
    /** Something has been played since the start: Undo and Start over. */
    hasMoves: boolean;
    /** Opens the puzzle's Hint (0.93.0); absent, no Hint button. */
    onHint?: () => void;
    /** Instead of the idle line under the board ("Now you do it."). */
    note?: string | null;
    /**
     * Moves the board plays by itself, in order and in the battle's own
     * beats, as if the player had (a hint, 0.93.0). Nobody wins while it
     * plays: `onDone` comes once the last has settled.
     */
    demo?: { moves: readonly Action[]; onDone: () => void } | null;
  };
  /** Opens the finished battle again, from its result (0.98.0). */
  onWatch?: () => void;
  /** A line at the top of the result, clear of all else on it (0.99.0). */
  resultNote?: ReactNode;
  /**
   * A finished battle watched back, or played on from a turn of it (0.98.0,
   * `watch/WatchScreen.tsx`). It never ends in a result: `bar` says how it
   * stands, and nothing about it is counted.
   */
  watch?: WatchedBattle;
}

/** What plays the watched battle's moves on the board. */
export interface WatchControls {
  /** One step's moves, at once and in the battle's own beats. */
  play: (moves: readonly Action[]) => void;
}

export interface WatchedBattle {
  /** Only looking: nobody plays, and a tap reads what it is on. */
  isLooking: boolean;
  controls?: RefObject<WatchControls | null>;
  /** Your chain as it stood where this starts. */
  chain: ChainState;
  /** The row at the foot of the screen. */
  bar: ReactNode;
  /** In End turn's place while looking (End turn itself, spent, without). */
  action?: ReactNode;
  exitLabel: string;
  onExit: () => void;
  /**
   * Your End turn ends it here (0.99.0, one turn played again): they never
   * get theirs.
   */
  onEndTurn?: () => void;
  /** Played on to its end: the last blow has landed. */
  onEnd?: (winner: Side) => void;
}

/** A hint's moves (0.93.0): before the first, between, and after the last. */
const DEMO_FIRST_MS = 700;
const DEMO_STEP_MS = 900;
const DEMO_END_MS = 1400;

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
/** A banner with a second line (where your Overdrive is) stays this long. */
const BANNER_SUB_MS = 2400;
/** When a deployed card hits the board, into its slam. */
const SLAM_MS = { light: 150, heavy: 195 } as const;
/** Two taps this close on End turn are one. */
const DOUBLE_TAP_MS = 600;
/** How near a drop may miss a place and still land. */
const DROP_GRACE_PX = 14;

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
  entrench: "charge",
  counterfire: "shell",
  nitro: "charge",
  smoke: "emp",
  reload: "charge",
  resupply: "scan",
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

/** A whole lane's target (Barrage, Scan, Hammerfall): one tall outline. */
function isLaneTarget(target: TargetOption | undefined): boolean {
  const action = target?.action;
  return action?.type === "order"
    ? action.target.kind === "lane"
    : action?.type === "overdrive";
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
  glow: "stroke-[var(--hp-neon,#f2c14e)]",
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
  ownName = "Your Walker",
  marks = 0,
  onAgain,
  isRematch = false,
  onRetryTurn,
  retryRound,
  beaten = 0,
  lost = 0,
  nextFight = null,
  isExplained = false,
  isTraining = false,
  modeTag,
  hasTells = false,
  rival,
  onBlow,
  log: initialLog,
  onLog,
  puzzle,
  onWatch,
  resultNote,
  watch,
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
  const [fall, setFall] = useState<FallId>("stagger-flash");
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
  /** How long that news holds "Your turn" back: yours has more to read. */
  const readyHold = useRef(READY_HOLD_MS);
  /** When your Overdrive was picked up: a double tap never uses it. */
  const overdriveOpenedAt = useRef(0);
  /** Your Walker was just hit: the screen's edges flash. */
  const [hurt, setHurt] = useState<{ id: number; weight: Weight } | null>(null);
  /** The place a drag is over, when it may land there. */
  const [hovered, setHovered] = useState<PlaceKey | null>(null);
  /** Your longest chain and the hits you took, kept with the battle. */
  const [log, setLog] = useState<BattleLog>(initialLog ?? NO_LOG);
  const logRef = useRef(log);
  /** Your chain this turn. */
  const chainRef = useRef<ChainState>(
    watch?.chain ?? { ...newChain("player"), best: log.chain }
  );

  /** Your longest against this commander before today, to beat or not. */
  const chainRecord =
    commander && rival?.bestChain
      ? { name: surnameOf(commander), count: rival.bestChain }
      : null;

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
  const demo = puzzle?.demo ?? null;
  const isDemo = demo !== null;
  /** Watched back: the board is only looked at (0.98.0). */
  const isLooking = watch?.isLooking ?? false;
  const isWatch = watch !== undefined;
  const shown = useMemo(() => {
    const held = withHolds(battle, holds);
    // A hint's moves win nothing: the puzzle goes back to its start. A
    // battle watched back has had its result.
    return isSettled && !isDemo && !isWatch ? held : { ...held, winner: null };
  }, [battle, holds, isSettled, isDemo, isWatch]);
  // Kept from when it began: the loss counts while they gloat over it.
  const [lostBefore] = useState(lost);
  const chatter = useChatter({
    commander,
    battle: shown,
    isChatterOn,
    rival,
    beaten,
    lost: lostBefore,
  });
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
        else if (name === "turnYours" || name === "turnTheirs")
          // Skipping ahead: no sound, but the music still knows whose turn.
          cueScore({ kind: "turn", isTheirs: name === "turnTheirs" });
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
                : order === "barrage" ||
                    order === "orbitalLance" ||
                    order === "counterfire"
                  ? "shell"
                  : order === "emp" || order === "blackout"
                    ? "emp"
                    : order === "overcharge" ||
                        order === "allIn" ||
                        order === "holdTheLine" ||
                        order === "rigged" ||
                        order === "rerun" ||
                        order === "entrench" ||
                        order === "nitro" ||
                        order === "reload" ||
                        order === "resupply"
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
                  ? "Blocked. Shot spent."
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
            // The music answers with that side's theme, on the beat.
            if (!isQuick) cueScore({ kind: "overdrive", faction: e.faction });
            break;
          }
          case "overdriveReady": {
            text = overdriveReadyBanner(
              id(),
              e.side,
              OVERDRIVES[e.faction].name
            );
            readyAt.current = performance.now();
            readyHold.current =
              e.side === "player" ? BANNER_SUB_MS : READY_HOLD_MS;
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
            if (performance.now() - readyAt.current < readyHold.current) {
              break;
            }
            text = turnBanner(id(), e.side, e.round, e.power);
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
        if (!text?.isOverdrive && !text?.isOnce) text = null;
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
        // A line saying where to tap stays long enough to read.
        later(
          () => setBanner((b) => (b?.id === shown.id ? null : b)),
          shown.sub ? BANNER_SUB_MS : 1100
        );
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
      const logged = logMove(logRef.current, {
        best: read.chain.best,
        hits: hitsTaken(before, result.events),
        round: before.round,
        played: { before, action, events: result.events },
      });
      if (logged !== logRef.current) {
        logRef.current = logged;
        setLog(logged);
        onLog?.(logged);
      }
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
    [finishBeats, isQuickEnemy, onBlow, onLog, playBeat, reactToEvents]
  );

  // A battle watched back plays each step as the screen asks (0.98.0).
  useImperativeHandle(
    watch?.controls,
    () => ({
      play: (moves) => {
        setSelection(null);
        for (const move of moves) play(move);
      },
    }),
    [play]
  );
  const onWatchEnd = watch?.onEnd;
  const { winner: decided } = battle;
  useEffect(() => {
    if (onWatchEnd && decided && isSettled) onWatchEnd(decided);
  }, [decided, isSettled, onWatchEnd]);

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
  const turnEndedAt = useRef(-DOUBLE_TAP_MS);
  useEffect(() => {
    if (!isEnemyTurn) {
      enemyTurnStart.current = true;
      return;
    }
    if (isPaused || !isSettled || isLooking) return;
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
    isLooking,
    isPaused,
    isFast,
    isQuickEnemy,
    isSettled,
    play,
    commander,
    pilot,
    tellBefore,
  ]);

  // A hint plays its moves (0.93.0): one at a time, each once the last
  // one's beats have landed, like the player had tapped them.
  const demoAt = useRef(0);
  useEffect(() => {
    demoAt.current = 0;
  }, [demo]);
  useEffect(() => {
    if (!demo || isPaused || !isSettled) return;
    const at = demoAt.current;
    if (at > demo.moves.length) return;
    const delay =
      at === 0
        ? DEMO_FIRST_MS
        : at < demo.moves.length
          ? DEMO_STEP_MS
          : DEMO_END_MS;
    const timer = window.setTimeout(() => {
      demoAt.current = at + 1;
      if (at < demo.moves.length) play(demo.moves[at]);
      else demo.onDone();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [battle, demo, isPaused, isSettled, play]);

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
  // The end screen brings in the music's result (0.64.0).
  useEffect(() => {
    if (showEnd && shown.winner)
      cueScore({ kind: "result", isWin: shown.winner === "player" });
  }, [showEnd, shown.winner]);

  /**
   * An Overdrive picked up is put away when the turn changes or the battle
   * ends, so one opened on their turn never sits armed on yours.
   */
  const turnKey = `${battle.active}-${battle.winner ?? ""}`;
  const [seenTurn, setSeenTurn] = useState(turnKey);
  if (seenTurn !== turnKey) {
    setSeenTurn(turnKey);
    if (selection?.kind === "overdrive") setSelection(null);
  }

  const targets = useMemo(
    () => (isLooking ? new Map() : targetsFor(battle, selection)),
    [battle, isLooking, selection]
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
  const player = battle.sides.player;
  /**
   * The cards in hand with a legal play right now. The engine offers only
   * one of two identical cards, so every copy of it counts (0.58.2).
   */
  const offered = new Set(
    actions.flatMap((a) =>
      a.type === "deploy" || a.type === "order" ? [a.card] : []
    )
  );
  const playableUnits = new Set(
    player.hand.filter((c) => offered.has(c.uid)).map((c) => c.unit)
  );
  const playable = new Set(
    player.hand.filter((c) => playableUnits.has(c.unit)).map((c) => c.uid)
  );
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

  const handleCancel = () => setSelection(null);

  const handlePlace = (side: Side, slot: SlotIndex) => {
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
    if (
      side === "player" &&
      isPlayerTurn &&
      !isLooking &&
      readySlots.has(slot)
    ) {
      setSelection(
        selection?.kind === "mech" && selection.slot === slot
          ? null
          : { kind: "mech", slot }
      );
      return;
    }
    setSelection(
      selection?.kind === "inspect" &&
        selection.side === side &&
        selection.slot === slot
        ? null
        : { kind: "inspect", side, slot }
    );
  };

  const handleEnemyWalker = () => {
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
    const target = targets.get(placeKey("player", "walker"));
    if (target) {
      play(target.action);
      setSelection(null);
      return;
    }
    if (!canGun || isLooking) {
      return setSelection(
        selection?.kind === "walker" ? null : { kind: "walker", side: "player" }
      );
    }
    setSelection(selection?.kind === "gun" ? null : { kind: "gun" });
  };

  const handleTrait = (side: Side) => {
    setSelection(
      selection?.kind === "trait" && selection.side === side
        ? null
        : { kind: "trait", side }
    );
  };

  /**
   * Tapped once it reads its rule; one with no target goes on the second
   * (its "Use" tap), unless that came as a quick double tap.
   */
  const handleOverdrive = (side: Side) => {
    if (selection?.kind !== "overdrive" || selection.side !== side) {
      overdriveOpenedAt.current = Date.now();
      return setSelection({ kind: "overdrive", side });
    }
    const use =
      side === "player" && !isLooking
        ? actions.find((a) => a.type === "overdrive" && a.lane === undefined)
        : undefined;
    if (use && Date.now() - overdriveOpenedAt.current < CONFIRM_GUARD_MS) {
      return;
    }
    setSelection(null);
    if (use) play(use);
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
    const whose = [
      [yours, ownStage],
      [foeId, foeStage],
    ] as const;
    for (const [who, stage] of whose)
      for (const pose of DOOMS)
        new window.Image().src = fallArt(who, pose, stage);
    import("../cinema/doom/film").catch(() => undefined);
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
          overdriveAt={overdriveHullOf(battle.sides[side].walkerMax)}
        />
      ) : undefined,
    };
  };

  /**
   * A side's Overdrive in words on its Walker bar (0.80.3), from the hull
   * the bar shows. The trait badge's panel reads its rule.
   */
  const countdownFor = (side: Side) =>
    overdriveCountdown(view.sides[side], view.sides[side].overdrive);

  const handleCard = (uid: number) => {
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
    if (watch?.onEndTurn) {
      watch.onEndTurn();
      return;
    }
    turnEndedAt.current = performance.now();
    play({ type: "end" });
  };

  /**
   * The turn button plays the rest of their turn at speed (0.58.2: only it
   * does; a tap on a card reads the card). A double tap on End turn isn't
   * one.
   */
  const handleSpeedUp = () => {
    if (performance.now() - turnEndedAt.current < DOUBLE_TAP_MS) return;
    setFastRound(battle.round);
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
              ownReady && !isLooking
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
                    className={`min-w-0 flex-1 rounded-[6px] ${isOn ? "hp-target" : ""}`}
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
  const ownOverdriveState: OverdriveButtonState = !isOwnOverdriveOpen
    ? "closed"
    : isLooking
      ? "read"
      : actions.some((a) => a.type === "overdrive" && a.lane === undefined)
        ? "confirm"
        : isOverdriveAim
          ? "aim"
          : "read";
  /** Yours picked up on your turn: End turn's place says Cancel. */
  const isOverdriveCancel = isOwnOverdriveOpen && isPlayerTurn;
  const enemyWalkerTarget = targets.get(placeKey("enemy", "walker"));
  const ownWalkerTarget = targets.get(placeKey("player", "walker"));

  const enemyCounts = puzzle ? (
    <span
      data-testid="hp-puzzle-name"
      className={`${DISPLAY} truncate leading-tight font-semibold text-[#a9b4c2] ${
        isRoomy ? "text-lg" : "text-[15px]"
      }`}
    >
      {puzzle.name}
    </span>
  ) : (
    <span
      className={`${DISPLAY} truncate leading-tight font-semibold text-[#a9b4c2] ${
        isRoomy ? "text-lg" : "text-[15px]"
      }`}
    >
      {isTraining && (
        <span data-testid="hp-battle-training" className="text-white">
          {"Training · "}
        </span>
      )}
      {!isTraining && modeTag && (
        <span data-testid="hp-battle-mode" className="text-white">
          {`${modeTag} · `}
        </span>
      )}
      Deck {enemy.deckCount} · Hand {enemy.handCount}
      {isEnemyTurn && (
        <span data-testid="hp-enemy-power" className="text-white">
          {` · Power ${enemy.power}`}
        </span>
      )}
      {enemy.traps > 0 && (
        <span data-testid="hp-enemy-traps" className="text-white">
          {` · ${enemy.traps} ${enemy.traps === 1 ? "trap" : "traps"}`}
        </span>
      )}
    </span>
  );

  const exitButton = (puzzle || watch) && (
    <button
      type="button"
      data-testid={watch ? "hp-watch-exit" : "hp-puzzle-exit"}
      aria-label={watch?.exitLabel ?? "Back to the map"}
      onClick={(event) => {
        event.stopPropagation();
        (watch ?? puzzle)?.onExit();
      }}
      className={`${GHOST_BUTTON} flex shrink-0 items-center justify-center ${
        isRoomy ? "size-14 text-2xl" : "size-11 text-lg"
      }`}
    >
      ✕
    </button>
  );

  /**
   * One move back (0.89.0): beside Start over where there is room; on a
   * phone, an arrow by the way out, so the board keeps its height.
   */
  const undoButton = puzzle?.onUndo && (
    <button
      type="button"
      data-testid="hp-puzzle-undo"
      aria-label="Undo"
      // Nothing played yet, or it's won: nothing to take back.
      disabled={!puzzle.hasMoves || battle.winner !== null}
      onClick={(event) => {
        event.stopPropagation();
        puzzle.onUndo?.();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} flex shrink-0 items-center justify-center bg-[#0a1017]/60 leading-none backdrop-blur-sm disabled:border-white/15 disabled:text-[#a9b4c2] ${
        isRoomy ? "h-[5.5rem] w-32 text-[30px]" : "size-11"
      }`}
    >
      {isRoomy ? (
        "Undo"
      ) : (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
          <path
            d="M7.5 4.5 3.5 8.5l4 4M4 8.5h7.5a5 5 0 0 1 0 10H9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );

  /** The puzzle's Hint (0.93.0): a plain word, never lit or moving. */
  const hintButton = puzzle?.onHint && (
    <button
      type="button"
      data-testid="hp-puzzle-hint"
      disabled={isDemo || battle.winner !== null}
      onClick={(event) => {
        event.stopPropagation();
        puzzle.onHint?.();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} flex shrink-0 items-center justify-center leading-none disabled:border-white/15 disabled:text-[#a9b4c2] ${
        isRoomy ? "h-14 px-4 text-2xl" : "h-11 px-2.5 text-lg"
      }`}
    >
      Hint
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
          className={`flex shrink-0 items-center justify-center rounded-[6px] border border-white/15 bg-[#0a1017]/70 backdrop-blur-sm ${neonOf("enemy")} ${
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
          // A puzzle's Walker never gets a turn to fire: the room goes to
          // its name and the Hint (0.93.0).
          gun={puzzle ? undefined : gunState(battle, "enemy")}
          gunDamage={gunNow(battle, "enemy")}
          countdown={countdownFor("enemy")}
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
      {hintButton}
      {!isRoomy && undoButton}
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
      label={ownName}
      hull={shown.sides.player.walker}
      max={player.walkerMax}
      isEnemy={false}
      isTarget={!!ownWalkerTarget}
      isDimmed={isOrderAim && !ownWalkerTarget}
      gun={selection?.kind === "gun" ? "armed" : gunState(battle, "player")}
      gunDamage={gunNow(battle, "player")}
      countdown={countdownFor("player")}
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
            className={`relative shrink-0 overflow-hidden rounded-[6px] ${
              isRoomy ? "h-14 w-11" : "h-11 w-[34px]"
            } ${PORTRAIT_TILE[ownLeader.id]}`}
          >
            {ownLeaderFace}
          </span>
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

  /**
   * A short phone has no room to spare: with your Overdrive stacked on it,
   * End turn is the Overdrive's height, so the pair costs the board less.
   */
  const shortEnd =
    isOwnReady && !isRoomy ? "[@media(max-height:700px)]:h-11" : "";
  const endTurn = watch?.action ? (
    watch.action
  ) : isOverdriveCancel ? (
    <button
      type="button"
      data-testid="hp-overdrive-cancel"
      onClick={(event) => {
        event.stopPropagation();
        handleCancel();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} shrink-0 bg-[#0a1017]/60 backdrop-blur-sm leading-none ${
        isRoomy
          ? "h-[5.5rem] w-44 text-[30px]"
          : `h-14 w-[6.5rem] text-[22px] ${shortEnd}`
      }`}
    >
      Cancel
    </button>
  ) : puzzle ? (
    <div className="flex shrink-0 gap-3">
      {isRoomy && undoButton}
      <button
        type="button"
        data-testid="hp-puzzle-reset"
        // Nothing played yet, or it's won: nothing to start over.
        disabled={!puzzle.hasMoves || battle.winner !== null}
        onClick={(event) => {
          event.stopPropagation();
          puzzle.onReset();
        }}
        className={`${GHOST_BUTTON} ${DISPLAY} shrink-0 bg-[#0a1017]/60 backdrop-blur-sm leading-none disabled:border-white/15 disabled:text-[#a9b4c2] ${
          isRoomy
            ? "h-[5.5rem] w-44 text-[30px]"
            : `h-14 w-[6.5rem] text-[22px] ${shortEnd}`
        }`}
      >
        Start over
      </button>
    </div>
  ) : isEnemyTurn ? (
    <button
      type="button"
      data-testid="hp-speed-up"
      disabled={isFast}
      onClick={(event) => {
        event.stopPropagation();
        handleSpeedUp();
      }}
      className={`${GHOST_BUTTON} ${DISPLAY} shrink-0 bg-[#0a1017]/60 backdrop-blur-sm leading-none disabled:border-white/15 disabled:text-[#a9b4c2] ${
        isRoomy
          ? "h-[5.5rem] w-44 text-[30px]"
          : `h-14 w-[6.5rem] text-[22px] ${shortEnd}`
      }`}
    >
      Speed up
    </button>
  ) : (
    <button
      type="button"
      data-testid="hp-end-turn"
      disabled={!isPlayerTurn || isLooking}
      onClick={(event) => {
        event.stopPropagation();
        handleEndTurn();
      }}
      className={`${AMBER_BUTTON} ${DISPLAY} shrink-0 leading-none font-semibold disabled:bg-white/10 disabled:text-[#a9b4c2] ${
        isRoomy
          ? "h-[5.5rem] w-44 text-[34px]"
          : `h-14 w-[6.5rem] text-[25px] ${shortEnd}`
      }`}
    >
      End turn
    </button>
  );

  /**
   * Your Overdrive, while ready, stacked on End turn (0.65.4): where your
   * eyes already are at the end of a turn.
   */
  const endColumn =
    player.faction && isOwnReady ? (
      <div
        className={`flex shrink-0 flex-col ${
          isRoomy
            ? "gap-2"
            : // Short: it may hang into the gap above the info line.
              "gap-1.5 [@media(max-height:700px)]:-mb-2 [@media(max-height:700px)]:gap-1"
        }`}
      >
        <OverdriveButton
          faction={player.faction}
          state={ownOverdriveState}
          isBig={isRoomy}
          onTap={() => handleOverdrive("player")}
        />
        {endTurn}
      </div>
    ) : (
      endTurn
    );

  const infoText =
    played && !selection
      ? playedLine(played)
      : !selection && puzzle?.note && !battle.winner
        ? puzzle.note
        : infoLine(battle, selection, targets, {
            isPuzzle: !!puzzle,
            isLooking,
          });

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
        className={`w-full text-pretty ${
          isLongLine(infoText)
            ? "line-clamp-4 text-sm leading-5"
            : "line-clamp-3 text-base leading-6"
        }`}
      >
        {infoText}
      </p>
    </div>
  ) : (
    <p
      data-testid="hp-info"
      aria-live="polite"
      // Long words get smaller type and a third line in the same room.
      className={`relative z-20 shrink-0 text-pretty [text-shadow:0_0_8px_#000,0_0_3px_#000] ${
        isRoomy ? "h-12" : "h-10"
      } ${
        isLongLine(infoText)
          ? isRoomy
            ? "line-clamp-3 text-sm leading-4"
            : "line-clamp-3 text-[11.5px] leading-[13.3px]"
          : isRoomy
            ? "line-clamp-2 text-base leading-6"
            : "line-clamp-2 text-[13px] leading-5"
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
          onPress={
            isLooking
              ? undefined
              : (uid, event) => begin({ kind: "card", uid }, event)
          }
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
        className={`hp-banner ${banner.sub ? "hp-banner-long" : ""} ${DISPLAY} block bg-[#0a1017]/85 backdrop-blur-sm px-4 py-3 text-center leading-none font-bold ${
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
        {banner.sub && (
          <span
            className={`mt-2 block font-semibold text-white ${
              isRoomy ? "text-2xl" : "text-lg"
            }`}
          >
            {banner.sub}
          </span>
        )}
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
        ground={lookOf("enemy") ?? "farm"}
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
                {endColumn}
              </div>
              {watch?.bar}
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
                {endColumn}
              </div>
              {watch?.bar}
            </div>
          </>
        ) : (
          <>
            {topBar}
            {speechLane}
            {board}
            <div className={`flex items-start ${isRoomy ? "gap-5" : "gap-3"}`}>
              {ownWalker}
              {endColumn}
            </div>
            {info}
            {hand}
            {watch?.bar}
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
              ? ownName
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
          ground={lookOf("enemy") ?? "farm"}
          stage={battle.winner === "enemy" ? ownStage : foeStage}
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
          bestChain={log.chain}
          record={chainRecord}
          beaten={beaten}
          nextFight={nextFight}
          onAgain={isRematch ? onAgain : undefined}
          onWatch={onWatch}
          note={resultNote}
        />
      )}
      {battle.winner && showEnd && !(isBlast && commander) && (
        <EndOverlay
          winner={battle.winner}
          ground={lookOf("enemy") ?? "farm"}
          rounds={battle.round}
          enemyName={enemyName}
          ownName={ownName}
          doneLabel={doneLabel}
          onDone={() => onDone(battle)}
          commander={commander}
          gloat={commander ? victoryLine(commander.id, lostBefore) : null}
          picture={
            pilot && (
              <PilotPoster pilot={pilot} isDown={battle.winner === "player"} />
            )
          }
          hits={biggestHits(log.hits)}
          isExplained={isExplained}
          onRetryTurn={onRetryTurn}
          retryRound={retryRound}
          bestChain={log.chain}
          record={chainRecord}
          onAgain={onAgain}
          againLabel={isRematch ? "Rematch" : "Again"}
          onWatch={onWatch}
          note={resultNote}
        />
      )}
    </div>
  );
}
