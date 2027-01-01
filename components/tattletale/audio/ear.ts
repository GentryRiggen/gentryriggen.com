import { KINDS } from "@/lib/tattletale/kinds";
import { gapTo } from "@/lib/tattletale/gran/view";
import type { Place, Round, RoundEvent } from "@/lib/tattletale/types";
import type { Eye } from "../engine/eye";
import type { Mood } from "./band";
import type { NoiseId } from "./noises";
import type { TattleSound } from "./tattleSound";

/** What a round sounds like, from where you are. */

/** Gran keeps her thoughts to herself for a while after each. */
const QUIET = 2.6;

export class Ear {
  private ticked = 0;
  private counted = -1;
  private tittered = 0;
  private wagged = -9;
  private spoke = -9;
  private wasHolding = false;
  private isChased = false;
  private time = 0;

  constructor(
    private readonly sound: TattleSound,
    private readonly eye: Eye
  ) {}

  open(): void {
    this.counted = -1;
    this.isChased = false;
    this.spoke = -9;
    this.wasHolding = false;
  }

  private from(r: Round, p: Place): [pan: number, gain: number] {
    const { shot, aspect } = this.eye;
    const pan = ((p.x - shot.x) / Math.max(3, shot.tall * aspect * 0.5)) * 0.8;
    const gap = Math.abs(p.x - r.kid.at.x) + Math.abs(p.f - r.kid.at.f) * 2.6;
    return [Math.max(-0.9, Math.min(0.9, pan)), 1 / (1 + gap * 0.11)];
  }

  private play(r: Round, id: NoiseId, p: Place, gain = 1): void {
    const [pan, near] = this.from(r, p);
    this.sound.noise(id, pan, near * gain);
  }

  hear(events: readonly RoundEvent[], r: Round, isTold = false): void {
    const { sound } = this;
    const say: TattleSound["say"] = (cue, isBig) => {
      if (isTold) return;
      if (!isBig && this.time - this.spoke < QUIET) return;
      this.spoke = this.time;
      sound.say(cue, isBig);
    };
    for (const e of events) {
      switch (e.is) {
        case "hunt":
          say("ready", true);
          break;
        case "fold":
          this.play(r, e.kind ? "fold" : "unfold", r.kid.at);
          if (e.at.spot) this.play(r, "cloth", r.kid.at);
          break;
        case "tag":
          this.play(r, "gasp", e.at);
          say("tag", true);
          break;
        case "step":
          if (e.who === "gran") this.play(r, "slipper", e.at);
          else if (e.gait === "run") this.play(r, "run", e.at);
          else if (e.gait === "shuffle") this.play(r, "shuffle", e.at);
          else if (e.gait === "carry") this.play(r, "carry", e.at);
          else this.play(r, "tiptoe", e.at);
          break;
        case "door": {
          const d = r.house.doors.find((o) => o.id === e.id)!;
          this.play(r, e.isOpen ? (e.isLoud ? "bang" : "open") : "shut", d);
          break;
        }
        case "splat":
          this.play(r, "splat", e.at);
          break;
        case "creak":
          this.play(r, "creak", e.at);
          break;
        case "slide":
          this.play(r, "slide", e.at);
          break;
        case "secret":
          this.play(r, "open", e.at, 0.7);
          break;
        case "squeak":
          this.play(r, "squeak", e.at);
          break;
        case "lift":
          this.play(r, "lift", e.at);
          break;
        case "put":
          this.play(r, "put", e.at);
          break;
        case "unplug":
          this.play(r, "clack", r.kid.at, 0.7);
          break;
        case "off":
          if ("clue" in e.intent && e.intent.clue) {
            this.play(r, "hm", r.gran.at, 1.3);
            say(`clue-${e.intent.clue.kind}`);
          }
          break;
        case "poke":
          this.play(r, "poke", e.at, 1.2);
          break;
        case "oops":
          say(e.isLie ? "fooled" : "oops");
          break;
        case "doubt":
          say("doubt");
          break;
        case "check":
          this.play(r, "cloth", e.at, 1.2);
          say("check");
          break;
        case "use": {
          const kind = r.things.find((o) => o.key === e.key)?.kind ?? r.kid.as;
          this.play(r, `use-${e.use}`, e.at, 1.25);
          if (kind && KINDS[kind].use === e.use) say(`use-${e.use}`);
          break;
        }
        case "stare":
          say("clue-stir");
          break;
        case "giggle":
          this.play(r, "giggle", e.at, 1.3);
          break;
        case "gasp":
          this.isChased = true;
          this.play(r, "gasp", e.at);
          say("gasp", true);
          break;
        case "lost":
          this.isChased = false;
          say("lost");
          break;
        case "sawSecret":
          say("secret", true);
          break;
        case "wag":
          if (this.time - this.wagged > 1.6) {
            this.wagged = this.time;
            this.play(r, "wag", e.at);
          }
          break;
        case "chime":
          sound.noise("chime", this.from(r, e.at)[0], 0.8);
          break;
        case "bluff":
          say("bluff");
          break;
        case "call":
          say("call", true);
          break;
        case "peep":
          this.play(r, "titter", e.at, 1.6);
          break;
        case "over":
          this.isChased = false;
          sound.noise(e.how === "kettle" ? "kettle" : e.how);
          say(e.how, true);
          break;
      }
    }
  }

  /** Each picture, while it is being played. */
  beat(r: Round, dt: number): Mood {
    const { sound } = this;
    this.time += dt;
    const { kid } = r;
    const isHid = kid.as !== null;
    sound.muffle(isHid && r.phase !== "over" ? 1 : 0);
    const [pan, near] = this.from(r, r.gran.at);
    sound.gran = { pan: pan * 0.8, gain: 0.4 + near * 0.6 };
    const isHunt = r.phase === "hunt";
    const gone = isHunt ? r.hunted / r.night.hunt : 0;
    sound.steam(isHunt ? gone * gone * gone : 0);

    if (r.phase === "count") {
      const n = Math.ceil(r.toCount);
      if (n !== this.counted && n > 0) {
        const isFirst = this.counted < 0;
        this.counted = n;
        if (isFirst) sound.say("hello", true);
        else if (!r.isSettled) sound.count(n);
        else if (!sound.isSpeaking && n > 5) sound.say("few");
      }
    }
    // The long clock, slower than a heart.
    this.ticked += dt;
    if (r.phase !== "over" && this.ticked > 1) {
      this.ticked %= 1;
      const [p, g] = this.from(r, r.house.clock);
      sound.noise(
        Math.floor(this.time) % 2 ? "tick" : "tock",
        p,
        0.45 + g * 0.55
      );
    }
    if (isHunt && isHid && kid.giggle > 0.3) {
      this.tittered += dt;
      if (this.tittered > 1.15 - kid.giggle * 0.85) {
        this.tittered = 0;
        sound.noise("titter", 0, 0.35 + kid.giggle * 0.9);
      }
    }
    if (kid.isHolding !== this.wasHolding) {
      this.wasHolding = kid.isHolding;
      if (isHunt && isHid)
        sound.noise(kid.isHolding ? "breath" : "phew", 0, 0.8);
    }
    if (r.phase === "count") return "count";
    if (this.isChased) return "chase";
    return gapTo(r) < 4.2 ? "near" : "hunt";
  }
}
