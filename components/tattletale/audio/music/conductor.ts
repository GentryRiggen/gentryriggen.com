import { createRandom } from "@/components/game-audio/music";
import {
  barOf,
  bpmOf,
  type Hand,
  type Moment,
  TITLE,
  type Where,
} from "./arrange";
import { type Note, swingAt } from "./notes";
import { type Cue, stingOf } from "./stings";
import { BARS, type SectionId } from "./tune";

/** How much faster the band plays when she has been asked to count faster. */
const HURRIED = 1.5;

/**
 * Keeps the band together. It is told what is going on, how hot it is and what
 * just happened, and every time it is asked it hands over the notes up to a
 * moment from now, each with its time. It makes no sound and knows no clock
 * but the one it is given, so tests can run a whole night through it.
 */

export interface Played {
  note: Note;
  /** Seconds, on the clock it was asked with. */
  t: number;
  /** How long, in seconds. */
  secs: number;
}

/** How quickly it gets hot, and how slowly it cools, in seconds. */
const HEATS = 0.32;
const COOLS = 0.95;
/** Over this she was here; then under that she has gone. */
const WAS_HERE = 0.6;
const HAS_GONE = 0.3;
/** Near enough for a poke to stop the band. */
const IN_EARSHOT = 0.5;

const HUNTS: readonly SectionId[] = ["theme", "gossip", "theme", "bridge"];
const CHASES: readonly SectionId[] = ["theme", "gossip", "theme", "bridge"];
const PLANS: readonly SectionId[] = ["bridge", "theme", "bridge", "gossip"];
const WINS: readonly SectionId[] = ["sunny", "sunny", "bridge", "sunny"];

export class Conductor {
  private readonly rnd: () => number;
  private moment: Moment = "off";
  private target = 0;
  private felt = 0;
  private climb = 0;
  private isHurried = false;
  /** When the next beat falls. */
  private t = 0;
  private beat = 0;
  private bar = 0;
  private turn = 0;
  /** Where in the round's list of sections this one began. */
  private from = 0;
  private hand: Hand = { lead: 0, comp: 0, walk: 0, nag: 0 };
  private was = -1;
  private stung = 0;
  /** Semitones up, as a chase wears on. */
  private key = 0;
  /** A sting that stops everybody else until it is over. */
  private sting: { t: number; beat: number; notes: Note[] } | null = null;
  /** Notes of a sting that go over the top, from the next beat. */
  private over: Note[] = [];
  /** Nothing more until something new: the round has ended. */
  private isDone = false;
  private wasHere = false;
  /** From here on, whatever was already promised is off. */
  cut: number | null = null;

  constructor(seed: number) {
    this.rnd = createRandom(seed);
  }

  /** How hot the band is playing, 0 to 1. */
  get heat(): number {
    return this.felt;
  }
  get now(): Moment {
    return this.moment;
  }

  /** What is going on. Saying it again changes nothing. */
  play(moment: Moment, now: number): void {
    if (moment === this.moment) return;
    const was = this.moment;
    this.moment = moment;
    this.isDone = false;
    this.key = 0;
    // The gasp and the "ready or not" see to their own joins.
    if (moment === "chase" || (moment === "hunt" && was !== "off")) {
      if (this.t > now) {
        this.restart();
        return;
      }
    }
    this.restart();
    this.felt = 0;
    this.target = 0;
    this.wasHere = false;
    this.over = [];
    this.cut = now;
    this.t = now + 0.08;
  }

  /** Another clock (iOS took the last one): the next beat is now. */
  reseat(now: number): void {
    this.t = now + 0.05;
    this.sting = null;
    this.over = [];
  }

  feel(heat: number): void {
    this.target = Math.max(0, Math.min(1, heat));
  }
  /** While she counts: how near she is to the end of it. */
  rise(climb: number, isHurried = false): void {
    this.isHurried = isHurried;
    this.climb = Math.max(0, Math.min(1, climb));
  }

  cue(cue: Cue, now: number, secs?: number): void {
    if (this.moment === "off") return;
    const isNear = this.felt >= IN_EARSHOT || this.target >= IN_EARSHOT;
    if (cue === "poke" && !isNear) return;
    if (cue === "wrong" && !isNear) {
      this.cue("wrongFar", now);
      return;
    }
    const sting = stingOf(cue, this.stung, secs);
    this.stung += 1;
    if (sting.beats === 0) {
      this.over.push(...sting.notes);
      return;
    }
    this.cut = now;
    this.over = [];
    const beat = 60 / sting.bpm;
    const t = now + 0.03;
    this.sting = { t, beat, notes: [...sting.notes] };
    this.t = t + sting.beats * beat;
    this.restart();
    if (cue === "wrong") {
      // Everybody breathes out, wherever she is standing.
      this.felt = Math.min(this.felt, 0.2);
      this.wasHere = false;
    }
    if (cue === "home" || cue === "kettle" || cue === "caught")
      this.isDone = true;
  }

  /** From the top of a section, with a new hand. */
  private restart(): void {
    this.beat = 0;
    this.bar = 0;
    this.turn = 0;
    this.from = Math.floor(this.rnd() * 4);
    this.deal();
  }
  private deal(): void {
    const pick = (n: number) => Math.floor(this.rnd() * n);
    let lead = pick(4);
    // Never the same front man twice running.
    if (lead === this.was) lead = (lead + 1) % 4;
    this.was = lead;
    this.hand = { lead, comp: pick(4), walk: pick(3), nag: pick(3) };
  }
  private section(): SectionId {
    const n = this.turn;
    switch (this.moment) {
      case "title":
        return TITLE[n % TITLE.length];
      case "plan":
        return PLANS[(n + this.from) % PLANS.length];
      case "hunt":
        return HUNTS[(n + this.from) % HUNTS.length];
      case "chase":
        // It always starts with the tune.
        return CHASES[(n + (this.from % 2) * 2) % CHASES.length];
      case "won":
        return WINS[n % WINS.length];
      case "lost":
        return n % 3 === 2 ? "bridge" : "theme";
      default:
        return "theme";
    }
  }

  private warm(secs: number): void {
    const to =
      this.moment === "hunt" || this.moment === "chase" ? this.target : 0;
    const slow = to > this.felt ? HEATS : COOLS;
    this.felt += (to - this.felt) * (1 - Math.exp(-secs / slow));
    if (this.moment !== "hunt") return;
    if (this.felt > WAS_HERE) this.wasHere = true;
    else if (this.wasHere && this.felt < HAS_GONE) {
      this.wasHere = false;
      this.cue("phew", this.t);
    }
  }

  /** Every note that begins before `until`, once. */
  next(now: number, until: number): Played[] {
    const out: Played[] = [];
    const { sting } = this;
    if (sting) {
      const left: Note[] = [];
      for (const note of sting.notes) {
        const t = sting.t + note.at * sting.beat;
        if (t >= until) left.push(note);
        else if (t > now - 0.1)
          out.push({ note, t, secs: note.long * sting.beat });
      }
      this.sting = left.length > 0 ? { ...sting, notes: left } : null;
    }
    if (this.moment === "off" || this.isDone) return out;
    // The page was asleep: on from here.
    if (this.t < now - 0.3) this.t = now + 0.05;
    while (this.t < until) {
      const bpm =
        bpmOf(this.moment, this.felt, this.climb) *
        (this.isHurried && this.moment === "count" ? HURRIED : 1);
      const secs = 60 / bpm;
      const where: Where = {
        moment: this.moment,
        section: this.section(),
        bar: this.bar,
        turn: this.turn,
        heat: this.felt,
        climb: this.climb,
        hand: this.hand,
        key: this.key,
        bpm,
        swing: swingAt(bpm),
      };
      const { beat, t } = this;
      for (const note of barOf(where))
        if (Math.floor(note.at + 1e-6) === beat)
          out.push({
            note,
            t: t + (note.at - beat) * secs,
            secs: note.long * secs,
          });
      if (this.over.length > 0) {
        for (const note of this.over)
          out.push({ note, t: t + note.at * secs, secs: note.long * secs });
        this.over = [];
      }
      this.warm(secs);
      this.t += secs;
      this.beat += 1;
      if (this.beat < 4) continue;
      this.beat = 0;
      this.bar += 1;
      if (this.bar < BARS) continue;
      this.bar = 0;
      this.turn += 1;
      // A chase goes up a step each time round: it feels like legs giving out.
      if (this.moment === "chase") this.key = (this.key + 1) % 5;
      this.deal();
    }
    return out;
  }
}
