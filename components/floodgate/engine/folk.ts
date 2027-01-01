import { Group } from "three";
import { HALF, indexAt, isOnMap } from "@/lib/floodgate/grid";
import { heightAt, levelAt, waterAt } from "@/lib/floodgate/sim";
import { KINDS } from "@/lib/floodgate/things";
import { folkLine, type FolkMood } from "@/lib/floodgate/folkLines";
import type {
  Goal,
  Session,
  SessionEvent,
  ThingId,
} from "@/lib/floodgate/types";
import { Beasts, type Pose } from "./beasts";
import type { Shared } from "./glsl";
import { person, WAIST } from "./models/people";
import {
  isGood,
  near as nearOf,
  roll,
  roundThings,
  turnTo,
  uphill,
} from "./walk";
import { Blots, type Blot } from "./wisps";

/**
 * The folk of the town. They walk in by the road when a place wakes, stroll
 * about, look at the river and bathe where a pool was dug for them. A flood is
 * no worry: each has a rubber ring. In the flood years they watch from a hill, so
 * nobody is in the town. Only a picture: the rules know nothing of it.
 */

const MOST = 30;
/** One is drawn for so many who live there. */
const ONE_FOR = 3;
const SPEED = 1.7;
/** Of their own height: deeper, and they float. */
const SWIMS = 0.3;
/** So deep a flood is enough for those who can't wait to use their ring. */
const WADES = 0.1;
/** Ways round something in the way, best first. */
const ROUND = [0.6, -0.6, 1.2, -1.2, 1.9, -1.9] as const;
const SHIRTS = [
  0xd94f3d, 0x3f7fb8, 0xe8b23a, 0x4f9a5b, 0x8a5fc0, 0xb85a9a, 0xe07f35,
  0x5cb3b0,
] as const;
/** Where there is something to stand and look at. */
const DRAWS: ReadonlySet<ThingId> = new Set([
  "house",
  "bakery",
  "shop",
  "stall",
  "school",
  "museum",
  "clocktower",
  "bandstand",
  "bigwheel",
  "greenhouse",
  "washing",
  "picnic",
  "statue",
  "slide",
  "kite",
  "balloon",
]);

interface Person extends Pose {
  doing: "stroll" | "stand" | "flee" | "float" | "watch";
  tx: number;
  tz: number;
  /** What it will look at once it is there. */
  fx: number;
  fz: number;
  left: number;
  /** Seconds before it comes at all; under 0: it is here. */
  wait: number;
  /** 0 to 1: nobody turns up or goes in a blink. */
  shown: number;
  full: number;
  /** Seconds that an arm stays up. */
  hi: number;
  /** In the water because it likes it. */
  bathes: boolean;
  /** For how long something was in the way. */
  stuck: number;
}
interface Spot {
  x: number;
  z: number;
  r: number;
  isBath?: boolean;
}

/** What stands at a goal is no `Thing`, but nobody walks through it. */
const SOLID: ReadonlySet<Goal["drawn"]> = new Set([
  "fountain",
  "wheel",
  "lamp",
  "moat",
]);
function roundGoals(s: Session, p: { x: number; z: number }): void {
  for (const { goal } of s.goals) {
    if (!SOLID.has(goal.drawn)) continue;
    const room = goal.r + 0.9;
    const [dx, dz] = [p.x - goal.x, p.z - goal.z];
    const far = Math.hypot(dx, dz);
    if (far >= room || far < 0.01) continue;
    p.x = goal.x + (dx / far) * room;
    p.z = goal.z + (dz / far) * room;
  }
}
function near(
  s: Session,
  at: { x: number; z: number },
  from: number,
  to: number
): { x: number; z: number } | null {
  const found = nearOf(s, at, from, to);
  if (found) roundGoals(s, found);
  return found;
}

export class Folk {
  readonly group = new Group();
  private readonly bodies: Beasts;
  private readonly blots: Blots;
  private readonly shades: Blot[] = [];
  private all: Person[] = [];
  private spots: Spot[] = [];
  /** While a flood of the flood years goes by: where they stand. */
  private hill: { x: number; z: number } | null = null;
  /** Smaller where the houses are. */
  private scale = 1;
  private much = 1;
  private t = 0;
  private tick = 0;
  /** Seconds that they still cheer. */
  private party = 0;
  private said = Math.floor(Math.random() * 40);

  constructor(u: Shared) {
    this.bodies = new Beasts(u, person(), MOST, true);
    this.blots = new Blots(u, MOST);
    for (let i = 0; i < MOST; i += 1) {
      const c = SHIRTS[(i * 5) % SHIRTS.length];
      const part = (by: number) => (((c >> by) & 255) / 255) ** 2.2;
      this.bodies.tint(i, part(16), part(8), part(0));
    }
    this.group.add(this.blots.mesh, this.bodies.mesh);
  }

  thin(much: number): void {
    this.much = much;
  }

  open(s: Session): void {
    this.all = [];
    this.party = 0;
    this.tick = 0;
    this.hill = null;
    this.scale = Math.sqrt(s.valley.scale ?? 1);
    this.look(s);
    for (let i = this.wanted(s); i > 0; i -= 1) this.all.push(this.atHome(s));
  }

  private wanted(s: Session): number {
    const n = s.town ? Math.ceil(s.town.folk / ONE_FOR) : 0;
    return Math.min(MOST, n);
  }

  /** What there is to go to. */
  private look(s: Session): void {
    this.spots = [];
    const { town } = s;
    if (!town) return;
    const { at, wishes } = town.plan;
    for (const t of s.things) {
      if (t.state !== "fixed" || !DRAWS.has(t.kind)) continue;
      // The far farm is a long walk, but somebody lives there too.
      this.spots.push({ x: t.x, z: t.z, r: KINDS[t.kind].r * t.size });
    }
    for (const { goal, isDone } of s.goals)
      if (isDone && Math.hypot(goal.x - at.x, goal.z - at.z) < 48)
        this.spots.push({ x: goal.x, z: goal.z, r: goal.r });
    for (const { id, wants } of wishes) {
      if (!town.had.wishes.includes(id)) continue;
      const { x, z, r } = wants.at;
      const isBath = wants.kind === "fill" && waterAt(s.field, x, z) > 0.55;
      // Twice: it is the best place there is.
      this.spots.push({ x, z, r, isBath }, { x, z, r, isBath });
    }
  }

  /** Somewhere high, dry and near, and all of them together. */
  private hillFor(s: Session): { x: number; z: number } | null {
    const at = s.town?.plan.at;
    if (!at) return null;
    let best = -1e9;
    let found: { x: number; z: number } | null = null;
    for (let k = 0; k < 160; k += 1) {
      const a = k * 2.4;
      const r = at.r + 4 + (k / 160) * 26;
      const [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
      if (!isGood(s, x, z)) continue;
      const high = heightAt(s.field, x, z) - heightAt(s.field, at.x, at.z);
      const good = Math.min(7, high) - (r - at.r) * 0.16;
      if (good <= best) continue;
      best = good;
      found = { x, z };
    }
    return found;
  }

  private make(x: number, z: number): Person {
    const i = this.all.length;
    // Every fourth is a child.
    const full = (i % 4 === 3 ? 1.35 : 1.85) * this.scale * roll(0.94, 1.06);
    return {
      x,
      y: 0,
      z,
      yaw: roll(0, 6.28),
      stride: roll(0, 6),
      walk: 0,
      low: 0,
      lie: 0,
      size: 0,
      wings: 0,
      lean: 0,
      look: 0,
      doing: "stand",
      tx: x,
      tz: z,
      fx: x,
      fz: z,
      left: roll(0.5, 5),
      wait: -1,
      shown: 1,
      full,
      hi: 0,
      bathes: false,
      stuck: 0,
    };
  }

  /** By a door, or on the hill. */
  private door(s: Session): { x: number; z: number } {
    const at = s.town!.plan.at;
    if (this.hill) return near(s, this.hill, 0.5, 5.5) ?? this.hill;
    for (let k = 0; k < 6; k += 1) {
      const spot = this.pick();
      const by = spot && near(s, spot, spot.r + 0.8, spot.r + 4);
      if (by) return by;
    }
    return near(s, at, 1, at.r + 8) ?? at;
  }
  private atHome(s: Session): Person {
    const at = this.door(s);
    const p = this.make(at.x, at.z);
    p.y = heightAt(s.field, at.x, at.z);
    p.size = p.full;
    if (this.hill) p.doing = "watch";
    return p;
  }
  private pick(): Spot | undefined {
    return this.spots[Math.floor(Math.random() * this.spots.length)];
  }

  hear(events: readonly SessionEvent[], s: Session): void {
    for (const e of events) {
      switch (e.kind) {
        case "grew":
          this.movesIn(s);
          this.party = Math.max(this.party, 2.5);
          break;
        case "rank":
          this.party = 8;
          break;
        case "awake":
          this.party = 12;
          break;
        case "granted":
          this.party = Math.max(this.party, 5);
          break;
        case "flood":
          // Up where it is dry, all who see it coming.
          this.hill = this.hillFor(s);
          if (this.hill)
            for (const p of this.all) if (p.doing !== "float") this.toHill(p);
          break;
        case "seen":
          this.hill = null;
          if (e.drops > 0) this.party = 2 + e.drops * 2;
          break;
        case "rewound":
          this.hill = null;
          break;
        case "year":
          this.hill = null;
          this.look(s);
          this.movesIn(s);
          this.party = Math.max(this.party, 3);
          break;
        case "years-over":
          this.party = 14;
          break;
        case "boom":
        case "burst":
          this.aside(e.x, e.z, 13);
          break;
        case "dug":
        case "piled":
          this.aside(e.x, e.z, 3.4);
          break;
      }
    }
  }

  /** They come in by the road, one after the other. */
  private movesIn(s: Session): void {
    const { road } = s.town!.plan;
    const isWay =
      isOnMap(road.x, road.z) && waterAt(s.field, road.x, road.z) < 0.1;
    for (let n = 0; this.all.length < this.wanted(s); n += 1) {
      const at = isWay && !this.hill ? road : this.door(s);
      const p = this.make(at.x + roll(-0.8, 0.8), at.z + roll(-0.8, 0.8));
      p.y = levelAt(s.field, at.x, at.z);
      p.shown = 0;
      p.wait = 0.8 + n * 0.75;
      this.go(s, p, true);
      this.all.push(p);
    }
  }

  private aside(x: number, z: number, r: number): void {
    for (const p of this.all) {
      const far = Math.hypot(p.x - x, p.z - z);
      if (far > r || p.doing === "float") continue;
      const k = (r + 2) / Math.max(0.3, far);
      p.doing = "flee";
      p.left = 1.1;
      p.tx = x + (p.x - x) * k;
      p.tz = z + (p.z - z) * k;
    }
  }

  /** On to somewhere else. */
  private go(s: Session, p: Person, isHome = false): void {
    p.stuck = 0;
    p.bathes = false;
    const spot = isHome || Math.random() < 0.72 ? this.pick() : undefined;
    // Not right across the valley for nothing.
    const isFar = spot && Math.hypot(spot.x - p.x, spot.z - p.z) > 34;
    if (spot && (isHome || !isFar)) {
      if (spot.isBath && Math.random() < 0.75) {
        const a = roll(0, 6.28);
        const r = Math.sqrt(Math.random()) * spot.r * 0.7;
        [p.tx, p.tz] = [spot.x + Math.sin(a) * r, spot.z + Math.cos(a) * r];
        p.bathes = true;
      } else {
        const at = near(s, spot, spot.r + 0.9, spot.r + 3.4);
        if (!at) return this.stand(p);
        [p.tx, p.tz] = [at.x, at.z];
      }
      [p.fx, p.fz] = [spot.x, spot.z];
    } else {
      const at = near(s, p, 3, 10);
      if (!at) return this.stand(p);
      [p.tx, p.tz] = [at.x, at.z];
      // The river is always worth a look.
      const friend = this.all[Math.floor(Math.random() * this.all.length)];
      [p.fx, p.fz] = friend ? [friend.x, friend.z] : [at.x, at.z + 1];
    }
    p.doing = "stroll";
    p.left = isHome ? 60 : 24;
  }
  private stand(p: Person): void {
    p.doing = "stand";
    p.left = roll(2.5, 9);
    if (Math.random() < 0.14) p.hi = 1.8;
  }

  update(s: Session, dt: number, isCalm: boolean): void {
    if (!s.town) {
      this.bodies.show([], 0);
      this.blots.show([]);
      return;
    }
    this.t += dt;
    this.tick += 1;
    this.party = Math.max(0, this.party - dt);
    if (this.tick % 90 === 1) this.look(s);
    // However it came about, as many as live there.
    if (this.tick % 30 === 0 && this.all.length < this.wanted(s))
      this.all.push(this.atHome(s));
    this.shades.length = 0;
    const n = Math.ceil(this.all.length * Math.max(0.3, this.much));
    for (let i = 0; i < n; i += 1) this.live(s, this.all[i], dt, i, isCalm);
    this.bodies.show(this.all, n);
    this.blots.show(this.shades);
  }

  private live(
    s: Session,
    p: Person,
    dt: number,
    i: number,
    isCalm: boolean
  ): void {
    if (p.wait > 0) {
      p.wait -= dt;
      p.size = 0;
      return;
    }
    const f = s.field;
    const cell = indexAt(p.x, p.z);
    const deep = waterAt(f, p.x, p.z);
    // In a flood every other one has the ring on before it is deep enough.
    const isKeen = i % 2 === 0 && (s.gate === 2 || s.surge > 0.05);
    const swims = (isKeen ? WADES : SWIMS) * p.full;
    p.left -= dt;
    p.hi = Math.max(0, p.hi - dt);

    const isHot = f.lava[cell] > 0.01;
    if (deep >= swims) p.doing = "float";
    else if (isHot || (deep > 0.1 && !p.bathes)) {
      if (p.doing !== "flee" || p.left < 0) {
        p.doing = "flee";
        p.left = roll(1, 1.8);
        const to = uphill(s, p);
        [p.tx, p.tz] = [to.x, to.z];
      }
    }

    let speed = 0;
    switch (p.doing) {
      case "float": {
        const run = Math.hypot(f.vx[cell], f.vz[cell]);
        p.x += f.vx[cell] * 0.75 * dt;
        p.z += f.vz[cell] * 0.75 * dt;
        p.yaw += Math.sin(this.t * 0.6 + i) * 0.5 * dt;
        // Where it bathes it paddles about, and gets out some day.
        if (p.bathes && run < 1.5) {
          const [dx, dz] = [p.tx - p.x, p.tz - p.z];
          const far = Math.hypot(dx, dz);
          if (far > 0.4) {
            p.x += (dx / far) * 0.7 * dt;
            p.z += (dz / far) * 0.7 * dt;
          } else if (p.left < -14) this.go(s, p);
          else if (Math.random() < dt * 0.3) {
            p.tx += roll(-1.5, 1.5);
            p.tz += roll(-1.5, 1.5);
          }
        } else if (p.bathes) p.bathes = false;
        if (deep < swims * 0.8) {
          p.doing = "flee";
          p.left = 1.5;
          const to = uphill(s, p);
          [p.tx, p.tz] = [to.x, to.z];
        }
        break;
      }
      case "flee":
        speed = SPEED * 2.1;
        if (p.left < 0 || Math.hypot(p.tx - p.x, p.tz - p.z) < 0.5)
          this.rest(p);
        break;
      case "stroll":
        speed = SPEED;
        if (Math.hypot(p.tx - p.x, p.tz - p.z) < 0.5 || p.left < 0)
          this.rest(p);
        break;
      case "watch":
        // Towards the river and the town, whatever comes.
        [p.fx, p.fz] = [s.town!.plan.at.x, s.town!.plan.at.z];
        if (!this.hill) this.stand(p);
        else if (Math.hypot(p.x - this.hill.x, p.z - this.hill.z) > 8)
          this.toHill(p);
        break;
      case "stand":
        if (this.hill) p.doing = "watch";
        else if (p.left < 0 && this.party <= 0) this.go(s, p);
    }
    if (this.party > 0 && p.doing === "stroll") speed *= 1.5;
    if (speed > 0) this.step(s, p, speed, dt);
    else if (p.doing !== "float") {
      const want = Math.atan2(p.fx - p.x, p.fz - p.z);
      p.yaw += turnTo(p.yaw, want) * Math.min(1, dt * 3);
    }

    // Right at the edge the river would have it: home it goes instead.
    const edge = HALF - 1.5;
    const isLeaving =
      Math.max(Math.abs(p.x), Math.abs(p.z)) > edge && p.doing === "float";
    const isLost = isLeaving || p.stuck > 2.5;
    p.shown = Math.min(1, Math.max(0, p.shown + (isLost ? -dt * 3 : dt * 2.5)));
    if (isLost && p.shown <= 0) {
      const at = this.door(s);
      Object.assign(p, { x: at.x, z: at.z, stuck: 0, doing: "stand", left: 2 });
      p.y = levelAt(f, at.x, at.z);
    }
    p.x = Math.min(HALF - 1, Math.max(1 - HALF, p.x));
    p.z = Math.min(HALF - 1, Math.max(1 - HALF, p.z));
    this.pose(s, p, dt, i, speed, isCalm);
  }

  private rest(p: Person): void {
    if (this.hill) p.doing = "watch";
    else this.stand(p);
  }
  private toHill(p: Person): void {
    p.doing = "stroll";
    p.left = 20;
    p.tx = this.hill!.x + roll(-4, 4);
    p.tz = this.hill!.z + roll(-4, 4);
  }

  /** One step on, round whatever is in the way. */
  private step(s: Session, p: Person, speed: number, dt: number): void {
    const f = s.field;
    const ahead = Math.atan2(p.tx - p.x, p.tz - p.z);
    const isFree = (way: number) => {
      const [x, z] = [p.x + Math.sin(way) * 1.3, p.z + Math.cos(way) * 1.3];
      if (!isOnMap(x, z)) return false;
      const rise = heightAt(f, x, z) - heightAt(f, p.x, p.z);
      if (Math.abs(rise) > 1.5 || f.lava[indexAt(x, z)] > 0.01) return false;
      return p.bathes || waterAt(f, x, z) < 0.12;
    };
    let way = ahead;
    if (p.doing === "stroll" && !isFree(ahead)) {
      const round = ROUND.find((a) => isFree(ahead + a));
      p.stuck += dt * (round === undefined ? 3 : 0.55);
      way = ahead + (round ?? 0);
    } else p.stuck = Math.max(0, p.stuck - dt);
    p.yaw += turnTo(p.yaw, way) * Math.min(1, dt * 7);
    const go = speed * dt * Math.max(0.2, Math.cos(turnTo(p.yaw, way)));
    p.x += Math.sin(p.yaw) * go;
    p.z += Math.cos(p.yaw) * go;
    p.stride += (go / (0.19 * p.full)) * 0.55;
    roundThings(s, p, 0.22 * p.full);
    roundGoals(s, p);
  }

  private pose(
    s: Session,
    p: Person,
    dt: number,
    i: number,
    speed: number,
    isCalm: boolean
  ): void {
    const f = s.field;
    const ease = (k: number) => 1 - Math.exp(-dt * k);
    const isAfloat = p.doing === "float";
    const isCheering = this.party > 0;
    p.walk += ((speed > 0 ? 1 : 0) - p.walk) * ease(9);
    // `low` is the ring.
    p.low += ((isAfloat ? 1 : 0) - p.low) * ease(7);
    const wave = p.hi > 0 ? 1 : 0;
    const both = isCheering
      ? 1
      : isAfloat
        ? 0.42
        : p.doing === "flee"
          ? 0.5
          : 0;
    p.wings += (Math.max(wave, both) - p.wings) * ease(8);
    p.lie += (both - p.lie) * ease(8);
    const look =
      p.doing === "stand" ? Math.sin(this.t * 0.8 + i * 2.1) * 0.6 : 0;
    p.look += (look - p.look) * ease(3);
    const grown = p.shown * p.shown * (3 - 2 * p.shown);
    p.size = p.full * grown;

    const ground = heightAt(f, p.x, p.z);
    const bob = isCalm ? 0 : Math.sin(this.t * 2.1 + i * 1.3) * 0.07;
    const y = isAfloat
      ? Math.max(levelAt(f, p.x, p.z) - WAIST * p.full + bob, ground)
      : ground + f.lava[indexAt(p.x, p.z)];
    p.y += (y - p.y) * ease(isAfloat ? 7 : 16);
    // Up and down for joy, each in its own time.
    if (isCheering && !isAfloat && !isCalm && p.walk < 0.5)
      p.y += Math.abs(Math.sin(this.t * 6.5 + i * 1.9)) * 0.09;
    p.lean += ((isAfloat ? bob * 1.5 : 0) - p.lean) * ease(5);
    if (isAfloat || grown < 0.3) return;
    this.shades.push({
      x: p.x,
      z: p.z,
      long: 0.95 * p.size,
      yaw: p.yaw,
      dark: 0.42,
      wide: 0.9,
      isFish: false,
      stride: 0,
    });
  }

  /** How many there are to see, for the tap. */
  get shown(): readonly Readonly<Pose>[] {
    const n = Math.ceil(this.all.length * Math.max(0.3, this.much));
    return this.all.slice(0, n).filter((p) => p.size > 0.5);
  }

  /** How many bob about in their rings, for the ear. */
  get afloat(): number {
    const n = Math.ceil(this.all.length * Math.max(0.3, this.much));
    let count = 0;
    for (let i = 0; i < n; i++) if (this.all[i].doing === "float") count += 1;
    return count;
  }

  /** One of `shown` is tapped: an arm goes up, and it says something. */
  greet(s: Session, who: Readonly<Pose>): string {
    const p = who as Person;
    p.hi = 2.4;
    this.said += 1;
    return folkLine(this.moodOf(s, p), this.said);
  }
  private moodOf(s: Session, p: Person): FolkMood {
    if (p.doing === "float") return "afloat";
    if (this.party > 0) return "party";
    if (p.doing === "flee" || (s.gate === 2 && s.rush > 0.35)) return "wet";
    if (s.mode === "play" && !s.goals.some((g) => g.isDone)) return "dry";
    return "day";
  }

  dispose(): void {
    this.bodies.dispose();
    this.blots.dispose();
  }
}
