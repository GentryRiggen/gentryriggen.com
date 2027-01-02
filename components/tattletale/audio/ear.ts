import { isHid } from "@/lib/tattletale/kid";
import { KINDS } from "@/lib/tattletale/kinds";
import { ALOUD, FAST } from "@/lib/tattletale/round";
import type { Place, Round, RoundEvent } from "@/lib/tattletale/types";
import { Counting } from "@/lib/tattletale/voice/counting";
import type { Eye } from "../engine/eye";
import { floorY, Z_WALK } from "../engine/layout";
import { roomAt } from "@/lib/tattletale/house/space";
import type { Mood } from "./band";
import { heatOf, isChase } from "./music/heat";
import type { NoiseId } from "./noises";
import type { TattleSound } from "./tattleSound";

/** What a round sounds like, from where you are. */

/** Gran keeps her thoughts to herself for a while after each. */
const QUIET = 2.6;
/** Over the band, always: they say where she is. */
const SLIPPERS = 2.4;
/** And these say where you are: measured against the band at its loudest. */
const FLOORBOARDS = 2.2;
const GIGGLES = 2.4;

export class Ear {
  private ticked = 0;
  private isTock = true;
  private readonly counting = new Counting();
  private tittered = 0;
  private wagged = -9;
  private spoke = -9;
  private wasHolding = false;
  private mood: Mood = "plan";
  private time = 0;

  constructor(
    private readonly sound: TattleSound,
    private readonly eye: Eye
  ) {}

  open(): void {
    this.counting.open();
    this.mood = "plan";
    this.spoke = -9;
    this.wasHolding = false;
  }

  /**
   * From outside you hear all of the house, each room from where it is. In a
   * room that one is close by, and the others come through its walls.
   */
  private from(r: Round, p: Place): [pan: number, gain: number, wall: number] {
    const { eye } = this;
    const pan = eye.side(p.x, floorY(p.f) + 0.9, Z_WALK) * 0.8;
    const side = Math.max(-0.9, Math.min(0.9, pan));
    const gap = Math.abs(p.x - r.kid.at.x) + Math.abs(p.f - r.kid.at.f) * 2.6;
    const room = eye.isInside ? eye.inRoom : null;
    if (!room) return [side, 0.94 / (1 + gap * 0.08), 0];
    if (roomAt(r.house, p) === room) return [side, 1.1 / (1 + gap * 0.05), 0];
    return [side, 0.9 / (1 + gap * 0.11), 0.72];
  }

  private play(r: Round, id: NoiseId, p: Place, gain = 1): void {
    const [pan, near, wall] = this.from(r, p);
    this.sound.noise(id, pan, near * gain, 0, wall);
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
      if (!isTold) this.strike(e, r);
      switch (e.is) {
        case "hurry":
          // Unless she would be talking over her own counting.
          if (r.toCount > ALOUD + 3 * FAST) say("hurry");
          break;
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
          if (e.who === "gran") {
            this.play(r, "slipper", e.at, SLIPPERS);
            sound.makeRoom(this.from(r, e.at)[1]);
          } else if (e.gait === "run") this.play(r, "run", e.at);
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
          this.play(r, "creak", e.at, FLOORBOARDS);
          sound.makeRoom(this.from(r, e.at)[1]);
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
        case "twice":
          this.play(r, "hm", r.gran.at, 1.3);
          say("lean");
          break;
        case "pass":
          // To herself, as she turns away; and then you may breathe.
          if (!isTold) {
            this.spoke = this.time;
            sound.say("oops", true, 1);
            this.play(r, "phew", e.at, 0.8);
          }
          break;
        case "stare":
          say("clue-stir");
          break;
        case "giggle":
          this.play(r, "giggle", e.at, GIGGLES);
          sound.makeRoom(1);
          break;
        case "gasp":
          this.play(r, "gasp", e.at);
          say("gasp", true);
          break;
        case "lost":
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
        case "heel":
          this.play(r, "heel", r.kid.at, FLOORBOARDS);
          break;
        case "slid":
          this.play(r, "scrape", r.kid.at, 1.4);
          break;
        case "sea":
          say("sea");
          break;
        case "whee":
          this.play(r, "slide", e.at);
          say("whee", true);
          break;
        case "chime":
          {
            const [pan, , wall] = this.from(r, e.at);
            sound.noise("chime", pan, 0.8, 0, wall);
          }
          break;
        case "bluff":
          say("bluff");
          break;
        case "call":
          say("call", true);
          break;
        case "phew":
          this.play(r, "phew", e.at);
          break;
        case "titter":
          this.play(r, "titter", e.at, 1.9);
          sound.makeRoom(0.8);
          break;
        case "peep":
          this.play(r, "titter", e.at, 1.6);
          break;
        case "over":
          sound.noise(e.how === "kettle" ? "kettle" : e.how);
          say(e.how, true);
          break;
      }
    }
  }

  /** What the band makes of it. */
  private strike(e: RoundEvent, r: Round): void {
    const { sound } = this;
    if (e.is === "gasp") sound.cue("gasp", r.night.gasp);
    else if (e.is === "over") sound.cue(e.how);
    else if (e.is === "oops" || e.is === "pass") sound.cue("wrong");
    else if (
      e.is === "hunt" ||
      e.is === "poke" ||
      e.is === "doubt" ||
      e.is === "lost" ||
      e.is === "chime"
    )
      sound.cue(e.is);
  }

  /** Each picture, while it is being played. */
  beat(r: Round, dt: number): Mood {
    const { sound } = this;
    this.time += dt;
    const { kid } = r;
    const isIn = isHid(r);
    // Looking on from outside, you hear the house better than you would.
    const deep = this.eye.isInside ? 0.7 : 0.45;
    sound.muffle(isIn && r.phase !== "over" ? deep : 0);
    const [pan, near, wall] = this.from(r, r.gran.at);
    // Her words are always plain enough to follow.
    sound.gran = {
      pan: pan * 0.8,
      gain: 0.4 + Math.min(1, near) * 0.6,
      wall: wall * 0.65,
    };
    const isHunt = r.phase === "hunt";
    const gone = isHunt ? r.hunted / r.night.hunt : 0;
    sound.steam(isHunt ? gone * gone * gone : 0);

    if (r.phase === "count") {
      const n = Math.ceil(r.toCount);
      const call = this.counting.hear(n, this.time, r.isHurried);
      if (typeof call === "number") sound.count(call);
      else if (call === "hello") sound.say(call, true);
      else if (call && !sound.isSpeaking) sound.say(call);
    }
    sound.heat(heatOf(r), 1 - r.toCount / r.night.count, r.isHurried);
    // The long clock: the band keeps it, or it keeps itself.
    const [clockPan, clockNear, clockWall] = this.from(r, r.house.clock);
    sound.clock = {
      pan: clockPan,
      gain: 0.45 + clockNear * 0.55,
      wall: clockWall,
    };
    this.ticked += dt * (r.isHurried ? FAST : 1);
    if (r.phase !== "over" && this.ticked > 1) {
      this.ticked %= 1;
      this.isTock = !this.isTock;
      if (!sound.hasBeat)
        sound.noise(
          this.isTock ? "tock" : "tick",
          clockPan,
          sound.clock.gain,
          0,
          clockWall
        );
    }
    if (isHunt && isIn && kid.giggle > 0.3) {
      this.tittered += dt;
      if (this.tittered > 1.15 - kid.giggle * 0.85) {
        this.tittered = 0;
        sound.noise("titter", 0, (0.35 + kid.giggle * 0.9) * GIGGLES);
        sound.makeRoom(0.6);
      }
    }
    const q = kid.quiet;
    const isHolding =
      kid.touch.isDown && (q?.id === "breathe" || q?.id === "sneeze");
    if (isHolding !== this.wasHolding) {
      this.wasHolding = isHolding;
      if (isHolding) sound.noise("breath", 0, 0.8);
    }
    this.mood = this.moodOf(r);
    return this.mood;
  }

  private moodOf(r: Round): Mood {
    if (r.phase === "count") return "count";
    // The band has just played the ending: let it ring.
    if (r.phase === "over") return this.mood;
    // Anything there may be before the count: nobody is in a hurry yet.
    if (r.phase !== "hunt") return "plan";
    return isChase(r) ? "chase" : "hunt";
  }
}
