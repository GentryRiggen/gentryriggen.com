import { Group, Matrix4, Vector3, type Mesh } from "three";
import { wrap } from "@/lib/tattletale/inside/place";
import { HALL, STAND } from "@/lib/tattletale/inside/places/museum/hall";
import type { Mood } from "@/lib/tattletale/inside/places/museum/puppy";
import type { Told } from "@/lib/tattletale/inside/places/museum/sneak";
import type { Gaze } from "@/lib/tattletale/inside/types";
import type { RealLook } from "../../../rooms/real/look";
import type { Doing, SeekerBody } from "../types";
import { Eyes, type Look } from "./eyes";
import { Rig, type Foot, type Stance } from "./rig";

/**
 * How Bones gets about. The rules only have his eyes; the rest of him comes
 * after them like a trailer, and his feet step to wherever he would fall over
 * without them. What he feels like (`Mood`) is in his head, his tail and his
 * ears, which he hasn't got.
 */

/** As big as he is: his eyes come to where the rules have them. */
const SIZE = 0.84;
/** From his hips to his eyes. */
const LONG = 2.02 * SIZE;
/** As far as he can look round without his hips coming along. */
const TWIST = 1.15;
const HIGH = 1.38;
const WIDE = 0.17 * SIZE;
/** So far apart are his hips from a pillar, at the least. */
const GIRTH = 0.42;

/** What he does of himself: the beginning, and how it ends. */
type Act =
  /** As the rules have him. */
  | "play"
  /** On his stand, as he has stood for a hundred years. */
  | "stand"
  /** Down off it: has anybody seen his bone? */
  | "wake"
  /** Back up on it, round once, and down. */
  | "home"
  | "sleep";

interface Want {
  down: number;
  pitch: number;
  high: number;
  nod: number;
  tilt: number;
  jaw: number;
  tailUp: number;
  wag: number;
  beat: number;
  arms: number;
  /** His eyes, and how much his teeth go. */
  open: number;
  happy: number;
  lit: number;
  chat: number;
}
/** At his ease, with his head up. */
const EASE: Want = {
  down: 0,
  pitch: 0,
  high: HIGH,
  nod: 0.1,
  tilt: 0,
  jaw: 0.02,
  tailUp: 0,
  wag: 0.35,
  beat: 3,
  arms: 0,
  open: 0.9,
  happy: 0.25,
  lit: 1,
  chat: 0,
};

const MOODS: Record<Mood, Partial<Want>> = {
  wake: {},
  amble: { down: 0.62, pitch: 0.12, nod: 0.55, wag: 0.7, beat: 5, happy: 0.4 },
  nose: {
    down: 1,
    pitch: 0.24,
    nod: 0.95,
    high: HIGH - 0.06,
    tailUp: 0.5,
    wag: 0.9,
    beat: 7,
    open: 0.6,
  },
  // Up, and as still as can be.
  perk: {
    down: 0.02,
    pitch: -0.07,
    nod: 0.02,
    wag: 0.05,
    beat: 2,
    tailUp: 0.5,
    open: 1.25,
    happy: 0,
  },
  look: {
    down: 0.05,
    pitch: -0.05,
    nod: 0.12,
    wag: 0.12,
    beat: 2,
    tailUp: 0.4,
    open: 1.1,
    happy: 0,
  },
  hm: { down: 0.16, nod: 0.18, tilt: 0.72, wag: 0, tailUp: 0.55, happy: 0 },
  trot: {
    down: 0.22,
    nod: 0.12,
    jaw: 0.05,
    wag: 1.1,
    beat: 11,
    tailUp: 0.9,
    happy: 0.6,
  },
  sniff: { down: 0.8, pitch: 0.16, nod: 0.72, wag: 0.5, beat: 8, tailUp: 0.7 },
  shrug: {
    down: 0.1,
    nod: 0.15,
    jaw: 0.03,
    wag: 1,
    beat: 9,
    tailUp: 0.5,
    happy: 1,
    chat: 1,
  },
  grab: {
    down: 0.1,
    nod: 0,
    jaw: 0.3,
    wag: 1.3,
    beat: 12,
    tailUp: 1,
    happy: 1,
  },
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const soft = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

interface Step {
  /** Where it stands. */
  x: number;
  z: number;
  turn: number;
  /** On its way: 0 to 1, or 1 if it stands. */
  t: number;
  fast: number;
  from: { x: number; z: number; turn: number };
  to: { x: number; z: number; turn: number };
}

/** The floor, or his stand. */
function groundAt(x: number, z: number): number {
  const over = Math.max(STAND.x0 - x, x - STAND.x1, STAND.z0 - z, z - STAND.z1);
  return STAND.y * soft(1 - over / 0.25);
}

const TALL = HALL.solids.filter((s) => s.y1 > 0.6);

/** What the other half of the place tells him: see `extras.ts`. */
const all = new WeakMap<object, Bones>();
export const bonesOf = (look: object): Bones | undefined => all.get(look);

const MID = {
  x: (STAND.x0 + STAND.x1) / 2,
  z: (STAND.z0 + STAND.z1) / 2,
};

export class Bones implements SeekerBody {
  readonly root = new Group();
  /** He is there before anybody seeks. */
  readonly isAlways = true;
  /** A foot is down, or his tail is: for whoever makes the sounds. */
  onStep: (x: number, z: number) => void = () => undefined;
  rig: Rig | null = null;
  private readonly eyes = new Eyes();
  private blinkAt = 2;
  act: Act = "stand";
  private t = 0;
  /** Where his eyes are drawn, and which way they look. */
  readonly eye: Gaze = { x: 0, y: 0, z: 0, turn: 0, tilt: 0 };
  private from: Gaze | null = null;
  private hips = { x: 0, z: 0 };
  private was = { x: 0, z: 0 };
  private speed = 0;
  private steps: [Step, Step];
  private last = 0;
  private readonly now: Want = { ...EASE };
  private clock = 0;
  private wagAt = 0;
  private head = 0;
  private lying = 0;
  mood: Mood = "wake";
  private moodFor = 0;

  constructor(
    private readonly look: RealLook,
    private readonly shade: Mesh
  ) {
    all.set(look, this);
    this.root.add(shade, this.eyes.mesh);
    const step = (): Step => ({
      x: 0,
      z: 0,
      turn: 0,
      t: 1,
      fast: 1,
      from: { x: 0, z: 0, turn: 0 },
      to: { x: 0, z: 0, turn: 0 },
    });
    this.steps = [step(), step()];
    void look.ready.then(() => {
      const from = look.extra("bones");
      if (!from || this.rig) return;
      this.rig = new Rig(from, look.material("bones"), SIZE);
      this.root.add(this.rig.mesh);
      this.draw();
    });
    this.stand();
  }

  /** Up on his stand, at once. */
  stand(): void {
    this.go("stand");
    this.put(MID.x + LONG * 0.52, MID.z, Math.PI / 2);
  }

  /** There at once, and looking that way. */
  put(x: number, z: number, turn: number): void {
    Object.assign(this.eye, { x, z, turn, tilt: 0 });
    this.hips = {
      x: x - Math.sin(turn) * LONG,
      z: z - Math.cos(turn) * LONG,
    };
    this.was = { x, z };
    this.speed = 0;
    this.head = turn;
    this.lying = 0;
    this.steps.forEach((s, i) => {
      const at = this.under(i, 0);
      Object.assign(s, { ...at, t: 1, from: at, to: at });
    });
    this.draw();
  }

  go(act: Act): void {
    this.act = act;
    this.t = 0;
    this.from = { ...this.eye };
  }

  private get yaw(): number {
    return Math.atan2(this.eye.x - this.hips.x, this.eye.z - this.hips.z);
  }

  /** Where that foot would like to be. */
  private under(
    i: number,
    ahead: number
  ): { x: number; z: number; turn: number } {
    const { yaw, hips } = this;
    const left = i === 0 ? 1 : -1;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const fore = 0.12 * SIZE + ahead;
    return {
      x: hips.x + sin * fore + cos * left * WIDE,
      z: hips.z + cos * fore - sin * left * WIDE,
      turn: yaw,
    };
  }

  /** His eyes this moment, whoever says where they are. */
  private lead(dt: number, rules: Gaze): void {
    const { eye, from } = this;
    this.t += dt;
    const near = (to: Gaze, k: number) => {
      eye.x += (to.x - eye.x) * k;
      eye.z += (to.z - eye.z) * k;
      eye.turn = wrap(eye.turn + wrap(to.turn - eye.turn) * k);
      eye.tilt += (to.tilt - eye.tilt) * k;
    };
    switch (this.act) {
      case "stand":
      case "sleep":
        return;
      case "wake": {
        // A look about him first, and then down.
        const k = soft((this.t - 0.9) / 1.9);
        const look = Math.sin(Math.min(1, this.t / 0.9) * Math.PI * 2) * 0.5;
        eye.x = mix(from!.x, rules.x, k);
        eye.z = mix(from!.z, rules.z, k);
        eye.turn = wrap(from!.turn + look + wrap(rules.turn - from!.turn) * k);
        if (k >= 1) this.go("play");
        return;
      }
      case "home": {
        // Up, and round once, as dogs do, and a bit more.
        const to = MID;
        const up = soft(this.t / 2.2);
        const round = soft((this.t - 1.9) / 2.4);
        const a = Math.PI / 2 + round * Math.PI * 2.1;
        const r = mix(LONG * 0.5, LONG * 0.42, round);
        // To lie in the moonlight, and in the middle of it.
        const x = to.x + Math.sin(a) * r + round * 0.2;
        const z = to.z + Math.cos(a) * r * 0.8 - round * 0.45;
        const wasX = eye.x;
        const wasZ = eye.z;
        eye.x = mix(from!.x, x, up);
        eye.z = mix(from!.z, z, up);
        const far = Math.hypot(eye.x - wasX, eye.z - wasZ);
        const way = Math.atan2(eye.x - wasX, eye.z - wasZ);
        if (far > 0.002)
          eye.turn = wrap(
            eye.turn + wrap(way - eye.turn) * (1 - Math.exp(-dt * 6))
          );
        if (this.t > 4.3) this.go("sleep");
        return;
      }
      default:
        near(rules, 1 - Math.exp(-dt * 16));
    }
  }

  /** The rest of him, after his eyes. */
  private trail(dt: number): void {
    const { eye, hips } = this;
    // He looks round so far, and then his hips have to come too.
    const off = wrap(eye.turn - this.yaw);
    const over = Math.sign(off) * Math.max(0, Math.abs(off) - TWIST);
    const turn = this.yaw + over * (1 - Math.exp(-dt * 5));
    hips.x = eye.x - Math.sin(turn) * LONG;
    hips.z = eye.z - Math.cos(turn) * LONG;
    for (const s of TALL) {
      const nx = Math.max(s.x0, Math.min(s.x1, hips.x));
      const nz = Math.max(s.z0, Math.min(s.z1, hips.z));
      const gap = Math.hypot(hips.x - nx, hips.z - nz);
      if (gap >= GIRTH || gap < 1e-4) continue;
      hips.x = nx + ((hips.x - nx) / gap) * GIRTH;
      hips.z = nz + ((hips.z - nz) / gap) * GIRTH;
    }
    const { bounds: b } = HALL;
    hips.x = Math.max(b.x0 + 0.5, Math.min(b.x1 - 0.5, hips.x));
    hips.z = Math.max(b.z0 + 0.5, Math.min(b.z1 - 0.5, hips.z));
  }

  private walk(dt: number): void {
    const { steps, hips } = this;
    const far = Math.hypot(hips.x - this.was.x, hips.z - this.was.z);
    const isFore =
      (hips.x - this.was.x) * Math.sin(this.yaw) +
        (hips.z - this.was.z) * Math.cos(this.yaw) >=
      0;
    this.was = { ...hips };
    const now = Math.min(3, far / Math.max(dt, 1e-3));
    this.speed += (now - this.speed) * (1 - Math.exp(-dt * 8));
    const { speed } = this;
    const long = 0.2 + Math.min(0.42, speed * 0.34);
    const fast = 1 / mix(0.46, 0.2, Math.min(1, speed / 2.4));
    const ahead = (isFore ? 1 : -1) * Math.min(0.5, speed * 0.3);
    const isUp = steps.some((s) => s.t < 1);
    if (!isUp || speed > 1.6) {
      let worst = -1;
      let most = long;
      steps.forEach((s, i) => {
        if (s.t < 1) return;
        const to = this.under(i, 0);
        const gap =
          Math.hypot(to.x - s.x, to.z - s.z) +
          Math.abs(wrap(to.turn - s.turn)) * 0.35 +
          (i === this.last ? 0 : 0.04);
        if (gap > most) [worst, most] = [i, gap];
      });
      const other = steps[1 - worst];
      if (worst >= 0 && (other.t >= 1 || other.t > 0.55)) {
        const s = steps[worst];
        this.last = worst;
        s.from = { x: s.x, z: s.z, turn: s.turn };
        s.t = 0;
        s.fast = fast;
      }
    }
    steps.forEach((s, i) => {
      if (s.t >= 1) return;
      s.t = Math.min(1, s.t + dt * s.fast);
      s.to = this.under(i, ahead);
      const k = soft(s.t);
      s.x = mix(s.from.x, s.to.x, k);
      s.z = mix(s.from.z, s.to.z, k);
      s.turn = wrap(s.from.turn + wrap(s.to.turn - s.from.turn) * k);
      if (s.t >= 1) this.onStep(s.x, s.z);
    });
  }

  /** As the rules have him now: what he is told, and what he is up to. */
  told: Told | null = null;

  update(dt: number, rules: Gaze, doing: Doing & { mood?: string }): boolean {
    this.clock += dt;
    const mood = this.moodNow(rules, doing);
    if (mood !== this.mood) {
      this.mood = mood;
      this.moodFor = 0;
    }
    this.moodFor += dt;
    this.lead(dt, rules);
    this.trail(dt);
    this.walk(dt);
    this.feel(dt, doing);
    this.draw();
    return true;
  }

  private moodNow(rules: Gaze, doing: Doing & { mood?: string }): Mood {
    if (this.act !== "play") return this.act === "home" ? "trot" : "wake";
    if (this.told?.isCarrying) return "grab";
    if (doing.mood && doing.mood in MOODS) return doing.mood as Mood;
    // A friend is him: all there is to go by is how he goes.
    if (doing.poke) return "grab";
    if (this.speed > 1) return "trot";
    return rules.tilt < -0.45 ? "nose" : "look";
  }

  private feel(dt: number, doing: Doing): void {
    const { now, mood, clock } = this;
    const want: Want = { ...EASE, ...MOODS[mood] };
    const isAsleep = this.act === "sleep";
    if (isAsleep)
      Object.assign(want, {
        wag: 0.5,
        beat: 2.2,
        tailUp: -0.2,
        nod: 0.42,
        down: 1.05,
        pitch: 0.1,
        open: 0,
        happy: 0,
        lit: 0.7,
      });
    if (this.act === "stand") this.still(want);
    if (this.act === "wake" && this.t < 1.1) {
      // Good evening! A stretch of the jaw, and his teeth chatter.
      want.jaw = 0.1;
      want.chat = 1;
      want.open = 1.3;
    }
    if (this.act === "home") Object.assign(want, { happy: 1, chat: 0.6 });
    // First to the one side; and if that doesn't help, to the other.
    if (mood === "hm" && this.moodFor > 0.75) want.tilt = -0.6;
    if (mood === "sniff" || mood === "nose") {
      const quick =
        Math.sin(clock * 24) * 0.05 * Math.max(0, Math.sin(clock * 3.1));
      want.nod += quick;
      want.jaw += Math.abs(quick) * 0.5;
    }
    if (mood === "amble") want.nod += Math.sin(clock * 2.1) * 0.06;
    if (mood === "look") want.tilt = Math.sin(clock * 1.3) * 0.12;
    if (mood === "shrug")
      want.tilt =
        Math.sin(this.moodFor * 21) *
        0.42 *
        Math.max(0, 1 - this.moodFor / 0.75);
    if (mood === "grab") {
      // Down for you, then up you come.
      const t = this.moodFor;
      const dip = soft(t / 0.35) * (1 - soft((t - 0.45) / 0.45));
      want.down = mix(0.1, 0.95, dip);
      want.nod = mix(0, 0.85, dip);
      want.pitch = mix(0, 0.2, dip);
      want.jaw = t < 0.4 ? 0.34 : 0.14;
    }
    if (doing.poke) want.jaw = 0.3;
    const quick = mood === "perk" || mood === "shrug" || mood === "grab";
    const k = 1 - Math.exp(-dt * (quick ? 13 : 6));
    for (const key of Object.keys(now) as (keyof Want)[])
      now[key] += (want[key] - now[key]) * k;
    this.wagAt += dt * now.beat;
    this.lying += ((isAsleep ? 1 : 0) - this.lying) * (1 - Math.exp(-dt * 1.9));
    const turn =
      this.eye.turn + (mood === "amble" ? Math.sin(clock * 1.15) * 0.3 : 0);
    this.head = wrap(
      this.head + wrap(turn - this.head) * (1 - Math.exp(-dt * 12))
    );
  }

  /** A hundred years on a stand; but every now and then... was that a wink? */
  private still(want: Want): void {
    const t = this.clock % 7;
    const isPeeking = t > 4.6 && t < 6.2;
    Object.assign(want, {
      wag: 0,
      jaw: 0.07,
      nod: 0,
      tilt: isPeeking ? 0.16 : 0,
      open: isPeeking ? 1 : 0,
      lit: isPeeking ? 1 : 0,
      happy: isPeeking ? 0.8 : 0,
    });
  }

  /** He blinks, like anybody. */
  private face(): Look {
    const { now, clock } = this;
    if (clock > this.blinkAt + 0.16)
      this.blinkAt = clock + 1.6 + ((clock * 7.3) % 1) * 3;
    const isBlink = clock > this.blinkAt;
    return { open: isBlink ? 0 : now.open, happy: now.happy, lit: now.lit };
  }

  private foot(i: number): Foot {
    const s = this.steps[i];
    const { lying } = this;
    const arc = s.t < 1 ? Math.sin(s.t * Math.PI) : 0;
    const lift = s.t < 1 ? Math.sin(Math.min(1, s.t * 1.25) * Math.PI) : 0;
    const high = 0.1 + Math.min(0.14, this.speed * 0.06);
    // Lying down they are out to the sides of him.
    const left = i === 0 ? 1 : -1;
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const out = lying * 0.16 * SIZE * left;
    const fore = lying * 0.42 * SIZE;
    const x = s.x + cos * out + sin * fore;
    const z = s.z - sin * out + cos * fore;
    return {
      x,
      z,
      y: groundAt(x, z) + arc * high,
      turn: s.turn,
      lift: Math.max(0, lift) * 0.8 * Math.min(1, 0.4 + this.speed),
    };
  }

  private draw(): void {
    const { rig, now, hips, lying, clock } = this;
    this.shade.position.set(hips.x, groundAt(hips.x, hips.z) + 0.004, hips.z);
    this.shade.scale.set(1.5, 1.5, 1);
    if (!rig) return;
    const { yaw } = this;
    const turn = wrap(this.head - yaw);
    const [a, b] = this.steps;
    const up = (s: Step) => (s.t < 1 ? Math.sin(s.t * Math.PI) : 0);
    const bob = (up(a) + up(b)) * 0.03 * Math.min(1.6, 0.5 + this.speed);
    const breath = Math.sin(clock * 1.7) * 0.012;
    const ground = groundAt(hips.x, hips.z) / SIZE;
    const s: Stance = {
      x: hips.x,
      z: hips.z,
      yaw,
      high: mix(now.high + bob + breath * 0.4, 0.56 + breath, lying) + ground,
      pitch: mix(now.pitch, 0.13, lying) + breath * 0.5,
      roll: (up(a) - up(b)) * 0.05 * Math.min(1, this.speed + 0.3),
      bend: mix(turn * 0.28, -1.0, lying),
      neck: mix(turn * 0.55, -1.5, lying),
      head: this.head + wrap(yaw - 2.9 - this.head) * lying,
      nod: now.nod,
      tilt: mix(now.tilt, -0.15, lying),
      down: now.down,
      jaw: now.jaw + now.chat * 0.07 * Math.max(0, Math.sin(clock * 38)),
      tail: mix(-turn * 0.5, 3.1, lying),
      tailUp: now.tailUp,
      wag: now.wag,
      wagAt: this.wagAt,
      arms: now.arms,
      feet: [this.foot(0), this.foot(1)],
    };
    rig.pose(s);
    this.eyes.update(rig.skull, this.face());
  }

  /** Where he holds something, and how that is turned. */
  grip(to: Matrix4): Matrix4 {
    return to.copy(this.rig?.skull ?? to);
  }
  get mouth(): Vector3 {
    return this.rig?.mouth ?? new Vector3(this.eye.x, 1, this.eye.z);
  }

  dispose(): void {
    this.rig?.dispose();
    this.eyes.dispose();
    this.rig = null;
  }
}
