import { hideAway } from "@/lib/tattletale/inside/tuck";
import { MOST_LEVEL } from "@/lib/tattletale/inside/hiding";
import type { Hid, Seeking } from "@/lib/tattletale/inside/seeking";
import { placeOf } from "@/lib/tattletale/inside/places";
import { think, newMind, type Mind } from "@/lib/tattletale/inside/brain";
import {
  glaring,
  newState,
  seenBy,
  STEP,
  thingOf,
  step,
  type Setup,
} from "@/lib/tattletale/inside/session";
import type { Act, Think } from "@/lib/tattletale/inside/places/types";
import type {
  Input,
  PlayerId,
  Seen,
  State,
} from "@/lib/tattletale/inside/types";

/**
 * A round as this device has it: what it may know, and what you do. Played
 * here against the game, or on somebody else's iPad (components/tattletale/net).
 */
export interface Play {
  readonly seen: Seen;
  /** What you do, kept until the next step; the last word counts. */
  send(input: Input): void;
  /** Time has gone by. True if there is anything new. */
  tick(dt: number): boolean;
  /** The room is on the screen, once a round: nobody waits for it now. */
  drawn?(): void;
  /** What she is up to, if it is Gran who seeks. */
  readonly doing?: string;
}

const MOST = 0.25;
/** So long into it, whoever hides can't help but squeak. */
const SQUEAKS = [22, 42, 60, 75];

const isAnyFound = ({ players }: State): boolean =>
  players.some((p) => p.role === "hide" && p.isFound);

/** How good you are at seeking, for a place with a rule of its own. */
const levelOf = ({ level }: Seeking): number =>
  Math.max(0, Math.min(MOST_LEVEL, Math.floor((level - 3) / 2)));

/** You are 0 and whoever lives there is 1. */
export class Solo implements Play {
  readonly state: State;
  seen: Seen;
  private mine: Input = {};
  private readonly mind: Mind;
  private readonly think: Think;
  private late = 0;
  private readonly onOver?: (isFound: boolean) => void;

  constructor({
    onOver,
    ...setup
  }: Omit<Setup, "roles"> & {
    /** Once, as it ends. */
    onOver?: (isFound: boolean) => void;
  }) {
    this.onOver = onOver;
    this.state = newState({
      how: "solo",
      ...setup,
      roles: ["hide", "seek"],
    });
    this.mind = newMind(setup.seed + 7);
    this.think = placeOf(setup.room).seeker.think ?? think;
    this.seen = seenBy(this.state, 0);
  }

  /** What she is up to, for what she says to herself. */
  get doing(): string {
    const { seeker } = placeOf(this.state.room);
    return seeker.doing?.(this.mind) ?? this.mind.doing.do;
  }

  send(input: Input): void {
    Object.assign(this.mine, input);
  }

  tick(dt: number): boolean {
    this.late = Math.min(MOST, this.late + dt);
    if (this.late < STEP) return false;
    while (this.late >= STEP) {
      this.late -= STEP;
      const inputs: Partial<Record<PlayerId, Input>> = { 0: this.mine };
      if (this.state.phase === "seek")
        inputs[1] = this.think(
          seenBy(this.state, 1),
          glaring(this.state, 1),
          this.mind,
          STEP
        );
      const { phase } = this.state;
      step(this.state, inputs);
      if (phase === "seek" && this.state.phase === "over")
        this.onOver?.(isAnyFound(this.state));
      const { turn, walk, isNoisy } = this.mine;
      // Held down until let go of; everything else is done once.
      this.mine = {
        ...(turn !== undefined && { turn }),
        ...(walk && { walk }),
        ...(isNoisy && { isNoisy: false }),
      };
    }
    this.seen = seenBy(this.state, 0);
    return true;
  }
}

/** You are 0 and seek; whoever hides is the game's own. */
export class SoloSeek implements Play {
  readonly state: State;
  seen: Seen;
  private mine: Input = {};
  private late = 0;
  /** What it hid as, and on what. */
  readonly hid: Hid;
  /** And what it does, if it isn't only standing there. */
  private readonly act: Act | null = null;
  private readonly onOver?: (isFound: boolean) => void;

  constructor({
    seeking = { level: 3, last: null },
    onOver,
    ...setup
  }: Omit<Setup, "roles"> & {
    /** How good you are, and what it was last time. */
    seeking?: Seeking;
    /** Once, as it ends. */
    onOver?: (isFound: boolean) => void;
  }) {
    this.onOver = onOver;
    const { hides } = placeOf(setup.room);
    this.state = newState({
      how: "seek",
      level: levelOf(seeking),
      ...setup,
      rules: { noises: SQUEAKS.length, ...hides?.rules, ...setup.rules },
      roles: ["seek", "hide"],
    });
    const { players, things, hand, room } = this.state;
    const [, it] = players;
    const key = it.role === "hide" ? it.key : -1;
    const dice = { s: setup.seed + 11 };
    const place = placeOf(room);
    const to =
      place.tuck?.(this.state, key, dice, seeking.last) ??
      hideAway(place.room, things, key, hand, dice, seeking);
    this.act = hides?.act(dice, seeking.level) ?? null;
    step(this.state, { 1: { be: to?.be } });
    step(this.state, { 1: { stand: to?.stand, isReady: true } });
    const me = thingOf(this.state, key);
    this.hid = { be: me.kind, on: me.pose.on };
    this.seen = seenBy(this.state, 0);
  }

  send(input: Input): void {
    Object.assign(this.mine, input);
  }

  tick(dt: number): boolean {
    this.late = Math.min(MOST, this.late + dt);
    if (this.late < STEP) return false;
    while (this.late >= STEP) {
      this.late -= STEP;
      const { phase, since } = this.state;
      const isNoisy =
        !this.act &&
        phase === "seek" &&
        SQUEAKS.some((at) => since >= at && since < at + STEP);
      step(this.state, {
        0: this.mine,
        ...(isNoisy && { 1: { isNoisy } }),
        ...(this.act && { 1: this.act(seenBy(this.state, 1), STEP) }),
      });
      if (phase === "seek" && this.state.phase === "over")
        this.onOver?.(isAnyFound(this.state));
      const { walk, look } = this.mine;
      this.mine = { ...(walk && { walk }), ...(look && { look }) };
    }
    this.seen = seenBy(this.state, 0);
    return true;
  }
}
