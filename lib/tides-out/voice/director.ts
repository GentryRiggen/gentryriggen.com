import { paceOf } from "../drive";
import type { Session, SessionEvent } from "../session";
import type { ToyId } from "../cars";
import { shuffled, turnTo, type Dice } from "../math";
import { FAR_IDS } from "../far/places";
import { farWords } from "../far/words";
import { BACK_AGAIN, REMARKS, type Topic } from "./remarks";

/** Quiet between two remarks, at the least, in seconds. */
export const GAP_S = 15;
/** Out of nowhere, after this long with nothing to say. */
const RANDOM_S = [100, 160] as const;
const IDLE_S = 16;

const TOYS: Partial<Record<ToyId, Topic>> = {
  gnome: "gnome",
  cow: "cow",
  toilet: "toilet",
  piano: "piano",
  jelly: "jelly",
  pizza: "pizza",
  sofa: "sofa",
  duck: "duck",
  fridge: "fridge",
  flamingo: "flamingo",
  dino: "dino",
};
const farAgain = (id: string) => {
  const far = FAR_IDS.find((x) => x === id);
  return far && farWords(far).again;
};
/** How often a thing is worth a word: 1 is every time (the gap allowing). */
const CHANCE: Partial<Record<Topic, number>> = {
  bump: 0.45,
  bonk: 0.4,
  honk: 0.3,
  hoops: 0.6,
  boing: 0.6,
  loop: 0.5,
  cannon: 0.7,
  bigair: 0.6,
  gnome: 0.8,
};

/**
 * Decides when the narrator says something about it, and what: never two
 * remarks close together, never the same one again before all have been heard.
 */
export class Director {
  private readonly bags = new Map<string, string[]>();
  private quiet = 4;
  private idle = 0;
  private isIdleTold = false;
  private next: number;
  private round = 0;
  private lastYaw = 0;

  constructor(private readonly roll: Dice) {
    this.next = this.wait();
  }
  private wait() {
    return RANDOM_S[0] + (RANDOM_S[1] - RANDOM_S[0]) * this.roll();
  }

  /** The next of these lines that hasn't been heard for longest. */
  pick(key: string, lines: readonly string[]): string {
    let bag = this.bags.get(key);
    if (!bag || bag.length === 0) {
      bag = shuffled(lines, this.roll);
      this.bags.set(key, bag);
    }
    return bag.pop()!;
  }
  region(id: string): string | null {
    const lines = BACK_AGAIN[id] ?? farAgain(id);
    return lines ? this.pick(`region:${id}`, lines) : null;
  }

  /** Something else was said: hold on a little. */
  told(): void {
    this.quiet = GAP_S;
    this.next = this.wait();
  }

  private topicOf(e: SessionEvent): Topic | null {
    switch (e.kind) {
      case "knock":
        return e.hard > 0.12 ? (TOYS[e.toy] ?? null) : null;
      case "bump":
        return e.hard > 0.55 ? "bump" : null;
      case "botch":
        return "botch";
      case "land":
        return e.air > 2.6 ? "bigair" : null;
      case "trick":
        return e.chain >= 3 ? "combo" : null;
      case "hole":
        return "hole";
      case "spat":
        return "spat";
      case "boing":
        return e.n >= 3 ? "boing" : null;
      case "hoop":
        return "hoops";
      case "bonk":
        return e.hard > 0.3 ? "bonk" : null;
      case "ping":
        return "honk";
      case "score":
        if (e.what === "goal") return "goal";
        if (e.what === "pins") return e.n >= e.of ? "strike" : null;
        return e.what;
      default:
        return null;
    }
  }

  /** `isBusy`: somebody is talking, or a page is open. */
  hear(
    events: readonly SessionEvent[],
    s: Session,
    isBusy: boolean
  ): string | null {
    if (isBusy || s.run || this.quiet > 0) return null;
    for (const e of events) {
      const topic =
        e.kind === "ride"
          ? s.world.open?.rides[e.i]?.kind === "cannon"
            ? "cannon"
            : "loop"
          : this.topicOf(e);
      if (!topic || this.roll() > (CHANCE[topic] ?? 1)) continue;
      return this.say(topic);
    }
    return null;
  }

  /** Time goes by, and she can't keep quiet for ever. */
  tick(dt: number, s: Session, isBusy: boolean): string | null {
    this.quiet = Math.max(0, this.quiet - dt);
    if (isBusy || s.run) return null;
    const { drive: d } = s;
    const by = turnTo(this.lastYaw, d.yaw);
    this.lastYaw = d.yaw;
    this.round =
      Math.abs(by) > 0.02 && !d.isAir ? this.round + by : this.round * 0.9;
    const isStill = paceOf(d) < 1.5 && !d.isAir;
    this.idle = isStill ? this.idle + dt : 0;
    if (!isStill) this.isIdleTold = false;
    this.next -= dt;
    if (this.quiet > 0) return null;
    if (this.idle > IDLE_S && !this.isIdleTold) {
      this.isIdleTold = true;
      return this.say("idle");
    }
    if (Math.abs(this.round) > 19) {
      this.round = 0;
      return this.say("spin");
    }
    if (this.next <= 0 && !isStill) return this.say("random");
    return null;
  }

  private say(topic: Topic): string {
    this.told();
    return this.pick(topic, REMARKS[topic]);
  }
}
