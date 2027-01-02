import { tuckIn } from "@/lib/tattletale/inside/tuck";
import { placeOf } from "@/lib/tattletale/inside/places";
import { think, newMind, type Mind } from "@/lib/tattletale/inside/brain";
import {
  glaring,
  newState,
  seenBy,
  STEP,
  step,
  type Setup,
} from "@/lib/tattletale/inside/session";
import type { Think } from "@/lib/tattletale/inside/places/types";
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

/** You are 0 and whoever lives there is 1. */
export class Solo implements Play {
  readonly state: State;
  seen: Seen;
  private mine: Input = {};
  private readonly mind: Mind;
  private readonly think: Think;
  private late = 0;

  constructor(setup: Omit<Setup, "roles">) {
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
  get doing(): Mind["doing"]["do"] {
    return this.mind.doing.do;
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
      step(this.state, inputs);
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

  constructor(setup: Omit<Setup, "roles">) {
    this.state = newState({
      how: "seek",
      ...setup,
      rules: { noises: SQUEAKS.length, ...setup.rules },
      roles: ["seek", "hide"],
    });
    const { players, things, hand, room } = this.state;
    const [, it] = players;
    const key = it.role === "hide" ? it.key : -1;
    const dice = { s: setup.seed + 11 };
    const place = placeOf(room);
    const to =
      place.tuck?.(this.state, key, dice) ??
      tuckIn(place.room, things, key, hand, dice);
    step(this.state, { 1: { be: to?.be } });
    step(this.state, { 1: { stand: to?.stand, isReady: true } });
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
        phase === "seek" &&
        SQUEAKS.some((at) => since >= at && since < at + STEP);
      step(this.state, { 0: this.mine, ...(isNoisy && { 1: { isNoisy } }) });
      const { walk, look } = this.mine;
      this.mine = { ...(walk && { walk }), ...(look && { look }) };
    }
    this.seen = seenBy(this.state, 0);
    return true;
  }
}
