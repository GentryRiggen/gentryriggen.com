/**
 * Everything that stands about or floats. Simple on purpose: a round foot, a
 * height and a lean, enough for a bathtub to go over the falls and never enough
 * to blow up.
 *
 * How a thing is turned: `yaw` round y, then `pitch` round its own x, then `roll`
 * round its own z (three.js order "YXZ"), about the point `pivotOf` above its foot.
 */
import { FLOOR, HALF, indexAt } from "./grid";
import { heightAt, levelAt, waterAt } from "./sim";
import { KINDS } from "./things";
import { bankAt, type Put } from "./years/bridge";
import type {
  Field,
  Sea,
  SessionEvent,
  Thing,
  ThingId,
  ThingPut,
  ToyId,
} from "./types";

const DT = 1 / 60;
const PULL = 20;
/** Of the depth that floats a thing: this much already carries it along. */
const DRAGS_AT = 0.5;
/** Units a second: how a spade beside it sends a stranded thing off. */
const HOP = 4;
export const MOST_TOYS = 40;
/** Seconds a place has to be dry before it is built on again, and from one
 * house to the next. */
const MENDS_IN = 6;
const MENDS_EACH = 0.8;
/** Water here is too much to build in; a pit or slope like this too rough. */
const TOO_WET = 0.15;
const TOO_ROUGH = 2.6;
/** Fixed things are looked at this often, in steps: they hardly ever change. */
const LOOK_EVERY = 6;
/** Ground may sink this far under a thing before it falls over. */
const SAG = 0.9;
/** Water this far over its two ends runs over the bridge's back. */
const DECK = 0.75;
/** Steeper than this is a wall. */
const WALL = 1.4;

const ROLLS: ReadonlySet<ThingId> = new Set([
  "beachball",
  "barrel",
  "log",
  "boulder",
]);
/** Tall things fall over when they come loose. */
const TOPPLES: ReadonlySet<ThingId> = new Set([
  "oak",
  "pine",
  "palm",
  "cactus",
  "windmill",
  "watertower",
  "lighthouse",
  "signpost",
]);
/** Stand on their ends, with the stream below; toys go under them. */
const SPANS: ReadonlySet<ThingId> = new Set(["bridge", "jetty"]);

interface Body {
  readonly thing: Thing;
  /** As it was put when the valley opened; null for a toy dropped in. */
  put: ThingPut | null;
  /** The ground it was built on. */
  base: number;
  /** How long the water has been pulling at it, in looks. */
  strain: number;
  /** Turning over in the air. */
  tumble: number;
  isOver: boolean;
  wasIn: boolean;
  /** This swipe has set it going already. */
  isNudged: boolean;
  /** Where it stood when the player, not the water, brought it down. */
  felled: { readonly x: number; readonly z: number } | null;
  /** Down, and its own place has been fit to build on for so long. */
  fitFor: number;
}

const clamp = (v: number, low: number, high: number) =>
  v < low ? low : v > high ? high : v;

/** `from` a part of the way to `to`, the short way round. */
function turned(from: number, to: number, part: number): number {
  const gap = to - from;
  return from + Math.atan2(Math.sin(gap), Math.cos(gap)) * part;
}

export class Toys {
  readonly things: Thing[] = [];
  private bodies: Body[] = [];
  private n = 0;
  private tick = 0;
  private mendedAt = -9;
  private puts: ThingPut[];
  private events: SessionEvent[] = [];

  constructor(
    private readonly field: Field,
    puts: readonly ThingPut[],
    private readonly sea: Sea | null,
    private readonly dice: () => number
  ) {
    this.puts = [...puts];
    this.reset();
  }

  /** Everything where it was put, and the dropped toys gone. */
  reset(): void {
    this.bodies = [];
    this.mendedAt = -9;
    this.things.length = 0;
    for (const put of this.puts) {
      this.add(put.kind, put.x, 0, put.z, put.yaw ?? 0, put.size ?? 1, put);
    }
    this.settle();
  }

  /** Take the ground as it is now for the ground they were built on. */
  settle(): void {
    for (const b of this.bodies) {
      if (b.thing.state !== "fixed") continue;
      this.ground(b);
      // What is put on a lake swims from the start.
      const { grip, floatsAt } = KINDS[b.thing.kind];
      const level = levelAt(this.field, b.thing.x, b.thing.z);
      if (grip > 0 || level - b.base < floatsAt) continue;
      b.thing.y = level - floatsAt * 0.8;
      b.thing.state = "loose";
      b.wasIn = true;
    }
  }

  /** Everything as it is now; call what it gives to have it so again. */
  keep(): () => void {
    const all = this.bodies.map((b) => {
      const { thing, ...rest } = b;
      return { b, thing: { ...thing }, rest: { ...rest } };
    });
    return () => {
      for (const { b, thing, rest } of all) {
        Object.assign(b.thing, thing);
        Object.assign(b, rest);
      }
      const then = new Set(all.map(({ b }) => b));
      for (const b of this.bodies.filter((one) => !then.has(one)))
        this.remove(b);
      for (const { b } of all) {
        if (this.bodies.includes(b)) continue;
        this.bodies.push(b);
        this.things.push(b.thing);
      }
    };
  }

  /** What the flood took stands again where it stood; dropped toys stay. */
  tidy(): void {
    for (const b of this.bodies)
      if (b.put && b.thing.state !== "fixed") this.stand(b, b.put, b.put);
  }

  /** The bridge that is the player's to put, if there is one. */
  private get span(): Body | undefined {
    return this.bodies.find((b) => b.put?.isSpan);
  }
  get bridge(): Put | null {
    const put = this.span?.put;
    return put ? { x: put.x, z: put.z, yaw: put.yaw ?? 0 } : null;
  }
  /** Over to there; `isHeld`: still in the hand, so a little higher. */
  moveBridge(to: Put, isHeld: boolean): void {
    const b = this.span;
    if (!b?.put) return;
    b.put = { ...b.put, ...to };
    this.stand(b, b.put, to);
    if (isHeld) b.thing.y += 0.6;
  }

  /** What was put here is still up. */
  isUp({ x, z }: { readonly x: number; readonly z: number }): boolean {
    return this.bodies.some(
      ({ put, thing }) => put?.x === x && put.z === z && thing.state === "fixed"
    );
  }

  /** The thing that stands for this one of the `puts`. */
  thingOf(put: ThingPut): Thing | undefined {
    return this.bodies.find((b) => b.put === put)?.thing;
  }

  /** The ground is back as it was: what fell with it stands again. */
  standAgain(isThere: (x: number, z: number) => boolean): void {
    for (const b of this.bodies) {
      if (!b.put || !b.felled || !isThere(b.felled.x, b.felled.z)) continue;
      this.stand(b, b.put, b.felled);
    }
  }

  private stand(b: Body, put: ThingPut, at: { x: number; z: number }): void {
    Object.assign(b.thing, {
      x: at.x,
      z: at.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: put.yaw ?? 0,
      pitch: 0,
      roll: 0,
      spin: 0,
      state: "fixed",
    });
    b.felled = null;
    b.isOver = b.wasIn = false;
    b.strain = b.tumble = b.fitFor = 0;
    this.ground(b);
  }

  /** The town puts up one thing more, for good. False: not now, its place is
   * under water or all dug up; `mend` does it later. */
  raise(put: ThingPut, t: number): boolean {
    this.puts.push(put);
    const { kind, x, z, yaw = 0, size = 1 } = put;
    const b = this.add(kind, x, 0, z, yaw, size, put);
    if (!this.isFit(put)) {
      b.thing.state = "gone";
      return false;
    }
    this.ground(b);
    b.thing.bornAt = t;
    return true;
  }

  /** One of what the town builds stands in its place again, if it is down and
   * the place is fit; `isFlood`: everybody waits. */
  mend(
    t: number,
    dt: number,
    isFlood: boolean,
    isBuilt: (put: ThingPut) => boolean
  ): Thing | null {
    let next: Body | null = null;
    for (const b of this.bodies) {
      if (!b.put || b.thing.state === "fixed" || !isBuilt(b.put)) continue;
      b.fitFor = !isFlood && this.isFit(b.put) ? b.fitFor + dt : 0;
      if (b.fitFor >= MENDS_IN && b.fitFor > (next?.fitFor ?? 0)) next = b;
    }
    if (!next?.put || t - this.mendedAt < MENDS_EACH) return null;
    this.mendedAt = t;
    this.stand(next, next.put, next.put);
    next.thing.bornAt = t;
    return next.thing;
  }

  /** Dry, no lava, and fairly level. */
  private isFit(put: ThingPut): boolean {
    const { kind, x, z, yaw = 0, size = 1 } = put;
    if (put.isSpan) return true;
    const foot = this.standing({ kind, x, z, yaw, size });
    if (levelAt(this.field, x, z) - foot > TOO_WET) return false;
    if (this.field.lava[indexAt(x, z)] > 0.01) return false;
    if (SPANS.has(kind)) return true;
    const r = KINDS[kind].r * size * 0.7;
    const round = [
      foot,
      heightAt(this.field, x + r, z),
      heightAt(this.field, x - r, z),
      heightAt(this.field, x, z + r),
      heightAt(this.field, x, z - r),
    ];
    return Math.max(...round) - Math.min(...round) < TOO_ROUGH;
  }

  drop(kind: ToyId, x: number, z: number): void {
    const toys = this.bodies.filter((b) => !b.put);
    if (toys.length >= MOST_TOYS) this.remove(toys[0]);
    const y = levelAt(this.field, x, z) + 7;
    const b = this.add(kind, x, y, z, this.dice() * Math.PI * 2, 1, null);
    b.thing.state = "loose";
    b.thing.vy = -2;
    b.thing.spin = (this.dice() - 0.5) * 3;
    b.tumble = (this.dice() - 0.5) * 2.4;
  }

  /** A new swipe may set everything going again. */
  newSwipe(): void {
    for (const b of this.bodies) b.isNudged = false;
  }

  /** Digging right beside a thing that has run aground makes it hop along, once
   * a swipe, so nothing the water leaves behind is stuck for good. */
  nudge(x: number, z: number, r: number, wayX: number, wayZ: number): void {
    for (const b of this.bodies) {
      const o = b.thing;
      if (o.state !== "loose" || b.isOver || b.isNudged) continue;
      const kind = KINDS[o.kind];
      const [dx, dz] = [o.x - x, o.z - z];
      if (Math.hypot(dx, dz) > r + kind.r * o.size) continue;
      if (Math.hypot(o.vx, o.vz) > 1) continue;
      if (waterAt(this.field, o.x, o.z) > kind.floatsAt * o.size * DRAGS_AT)
        continue;
      b.isNudged = true;
      const isGoing = Math.hypot(wayX, wayZ) > 0.01;
      const way = isGoing ? Math.atan2(wayZ, wayX) : Math.atan2(dz, dx);
      o.vx += Math.cos(way) * HOP;
      o.vz += Math.sin(way) * HOP;
      o.vy = HOP * 1.4;
    }
  }

  /** A blast: near things fly, and what stood fast comes loose. */
  throwFrom(x: number, z: number, r: number): void {
    const reach = r * 1.7;
    for (const b of this.bodies) {
      const o = b.thing;
      if (o.state === "gone" || b.isOver) continue;
      const dx = o.x - x;
      const dz = o.z - z;
      const far = Math.hypot(dx, dz);
      if (far > reach) continue;
      if (o.state === "fixed" && far > r) continue;
      if (o.state === "fixed") this.fell(b);
      const push = 1 - far / reach;
      const way = far > 0.1 ? Math.atan2(dz, dx) : this.dice() * Math.PI * 2;
      const heavy = KINDS[o.kind].buoyancy < 0.3 ? 0.75 : 1;
      o.vx += Math.cos(way) * (3 + 9 * push) * heavy;
      o.vz += Math.sin(way) * (3 + 9 * push) * heavy;
      o.vy += (6 + 11 * push) * heavy;
      o.spin += (this.dice() - 0.5) * 8;
      b.tumble = (this.dice() < 0.5 ? -1 : 1) * (2 + 5 * push);
    }
  }

  step(): SessionEvent[] {
    this.events = [];
    this.tick++;
    let hasGone = false;
    for (const b of this.bodies) {
      if (b.thing.state === "fixed") {
        if ((this.tick + b.thing.n) % LOOK_EVERY === 0) this.look(b);
      } else if (b.thing.state === "loose") {
        this.move(b);
        if (b.thing.state !== "loose" && !b.put) hasGone = true;
      }
    }
    this.bump();
    if (hasGone) {
      for (const b of this.bodies.filter(
        (one) => !one.put && one.thing.state === "gone"
      )) {
        this.remove(b);
      }
    }
    return this.events;
  }

  private add(
    kind: ThingId,
    x: number,
    y: number,
    z: number,
    yaw: number,
    size: number,
    put: ThingPut | null
  ): Body {
    const thing: Thing = {
      n: this.n++,
      kind,
      size,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      pitch: 0,
      roll: 0,
      spin: 0,
      state: "fixed",
    };
    const body: Body = {
      thing,
      put,
      base: y,
      strain: 0,
      tumble: 0,
      isOver: false,
      wasIn: false,
      isNudged: false,
      felled: null,
      fitFor: 0,
    };
    this.things.push(thing);
    this.bodies.push(body);
    return body;
  }

  private remove(b: Body): void {
    this.bodies.splice(this.bodies.indexOf(b), 1);
    this.things.splice(this.things.indexOf(b.thing), 1);
  }

  private fell(b: Body): void {
    b.felled = { x: b.thing.x, z: b.thing.z };
    this.free(b);
  }

  private free(b: Body): void {
    b.thing.state = "loose";
    b.thing.spin = (this.dice() - 0.5) * 1.5;
  }

  /** Down on the ground as it is, which is the ground it was built on. */
  private ground(b: Body): void {
    if (b.put?.isSpan) {
      b.thing.y = b.base = this.banks(b.thing);
    } else b.thing.y = b.base = this.standing(b.thing);
  }

  /** The height a fixed thing stands at. */
  private standing(
    o: Pick<Thing, "kind" | "x" | "z" | "yaw" | "size">
  ): number {
    if (!SPANS.has(o.kind)) return heightAt(this.field, o.x, o.z);
    const r = KINDS[o.kind].r * o.size;
    const round: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = o.yaw + (i * Math.PI) / 4;
      round.push(
        heightAt(this.field, o.x + Math.cos(a) * r, o.z + Math.sin(a) * r)
      );
    }
    round.sort((a, b) => b - a);
    return (round[0] + round[1] + round[2] + round[3]) / 4;
  }

  /** How high a bridge lies there, between its two banks. */
  private banks({ x, z, yaw, size, kind }: Thing): number {
    const r = KINDS[kind].r * size;
    const [ex, ez] = [Math.cos(yaw) * r, -Math.sin(yaw) * r];
    const one = bankAt(this.field, x + ex, z + ez);
    return (one + bankAt(this.field, x - ex, z - ez)) / 2;
  }

  /** Only what runs over its back takes it: it stands on legs of stone,
   * whatever is dug or washed away round them. */
  private lookSpan(b: Body): void {
    const o = b.thing;
    b.base = this.banks(o);
    o.y += (b.base - o.y) * 0.5;
    const i = indexAt(o.x, o.z);
    const speed = Math.hypot(this.field.vx[i], this.field.vz[i]);
    const over = levelAt(this.field, o.x, o.z) - o.y - DECK;
    const isPulled = over > 0 && speed >= KINDS[o.kind].grip;
    b.strain = isPulled ? b.strain + 1 : Math.max(0, b.strain - 1);
    if (b.strain < 4) return;
    this.free(b);
    b.wasIn = true;
    this.events.push({ kind: "afloat", thing: o.kind, x: o.x, z: o.z });
  }

  private look(b: Body): void {
    if (b.put?.isSpan) return this.lookSpan(b);
    const o = b.thing;
    const kind = KINDS[o.kind];
    const stand = this.standing(o);
    if (b.base - stand > SAG) {
      this.fell(b);
      return;
    }
    // It settles with the ground, and rises when earth is piled under it.
    o.y += (stand - o.y) * 0.5;
    const i = indexAt(o.x, o.z);
    const speed = Math.hypot(this.field.vx[i], this.field.vz[i]);
    const deep = levelAt(this.field, o.x, o.z) - o.y;
    const isPulled = deep >= kind.floatsAt * o.size && speed >= kind.grip;
    b.strain = isPulled ? b.strain + 1 : Math.max(0, b.strain - 1);
    if (b.strain < 4) return;
    this.free(b);
    o.vx = this.field.vx[i] * 0.3;
    o.vz = this.field.vz[i] * 0.3;
    b.wasIn = true;
    this.events.push({ kind: "afloat", thing: o.kind, x: o.x, z: o.z });
  }

  private move(b: Body): void {
    const o = b.thing;
    const f = this.field;
    if (b.isOver) {
      o.vy -= PULL * DT;
      o.x += o.vx * DT;
      o.y += o.vy * DT;
      o.z += o.vz * DT;
      o.pitch += b.tumble * DT;
      o.yaw += o.spin * DT;
      if (o.y < FLOOR - 26) o.state = "gone";
      return;
    }

    const kind = KINDS[o.kind];
    const r = kind.r * o.size;
    const draft = kind.floatsAt * o.size;
    const isFloater = kind.buoyancy >= 0.3;
    const ground = heightAt(f, o.x, o.z);
    const level = levelAt(f, o.x, o.z);
    const deep = level - ground;
    const isIn = deep > 0.08 && o.y < level;
    const cell = indexAt(o.x, o.z);
    const wx = f.vx[cell];
    const wz = f.vz[cell];
    const run = Math.hypot(wx, wz);

    if (isIn && !b.wasIn && o.vy < -4) {
      this.events.push({ kind: "splash", thing: o.kind, x: o.x, z: o.z });
    }
    b.wasIn = isIn;

    // Up and down.
    let ay = -PULL;
    if (isIn) {
      ay += isFloater
        ? PULL * clamp((level - o.y) / draft, 0, 1.8)
        : PULL * 0.6;
      ay -= o.vy * 3.5;
      if (isFloater && run > 2.5) {
        ay += (this.dice() - 0.5) * Math.min(run, 9) * 7;
      }
    }
    o.vy = clamp(o.vy + ay * DT, -30, 22);
    o.y += o.vy * DT;
    const isDown = o.y <= ground + 0.02;
    if (isDown) {
      o.y = Math.max(o.y, ground);
      const bounce = o.kind === "beachball" ? 0.6 : 0.2;
      o.vy = o.vy < -2.5 ? -o.vy * bounce : Math.max(0, o.vy);
    }

    // The water takes it along: gently in the shallows, wholly once it floats.
    // What floats bobs over the shallows, or it would strand at every riffle.
    const held = clamp(deep / (isFloater ? draft * DRAGS_AT : draft), 0, 1);
    if (isIn) {
      const pull = clamp((isFloater ? 3.2 : 1.8) * held * DT, 0, 1);
      o.vx += (wx - o.vx) * pull;
      o.vz += (wz - o.vz) * pull;
    }

    const gx =
      (heightAt(f, o.x + 0.6, o.z) - heightAt(f, o.x - 0.6, o.z)) / 1.2;
    const gz =
      (heightAt(f, o.x, o.z + 0.6) - heightAt(f, o.x, o.z - 0.6)) / 1.2;
    const steep = Math.hypot(gx, gz);
    const isRolling = ROLLS.has(o.kind) || (!isFloater && isIn);
    if (isDown) {
      const weight = isFloater ? 1 - held : isIn ? 0.45 : 1;
      const flat = 1 / (1 + steep * steep);
      o.vx -= PULL * gx * flat * weight * DT;
      o.vz -= PULL * gz * flat * weight * DT;
      const rub = (isRolling ? 0.1 : 0.45) * PULL * weight * Math.sqrt(flat);
      const speed = Math.hypot(o.vx, o.vz);
      const kept = speed > 0 ? Math.max(0, speed - rub * DT) / speed : 0;
      o.vx *= kept;
      o.vz *= kept;
    }
    const speed = Math.hypot(o.vx, o.vz);
    if (speed > 16) {
      o.vx *= 16 / speed;
      o.vz *= 16 / speed;
    }

    this.go(b, Math.max(o.y, ground), gx, gz, steep);
    if (b.isOver) return;
    this.lean(b, r, isDown, isIn, isRolling, run);
  }

  /** On to the next place, unless there is a wall or the end of the world. */
  private go(
    b: Body,
    foot: number,
    gx: number,
    gz: number,
    steep: number
  ): void {
    const o = b.thing;
    const x = o.x + o.vx * DT;
    const z = o.z + o.vz * DT;
    const moved = Math.hypot(x - o.x, z - o.z);
    const rise = heightAt(this.field, x, z) - foot;
    if (moved > 0.001 && rise > 0.04 && rise > moved * WALL) {
      const nx = steep > 0.01 ? gx / steep : o.vx / (moved / DT);
      const nz = steep > 0.01 ? gz / steep : o.vz / (moved / DT);
      const into = o.vx * nx + o.vz * nz;
      if (into > 0) {
        o.vx -= nx * into * 1.35;
        o.vz -= nz * into * 1.35;
        o.spin += (this.dice() - 0.5) * Math.min(into, 4);
      }
      return;
    }
    o.x = x;
    o.z = z;
    if (Math.abs(x) < HALF && Math.abs(z) < HALF) return;
    const sides = this.sea?.sides ?? [];
    const isSeaX = sides.includes(x > 0 ? "east" : "west");
    const isSeaZ = sides.includes(z > 0 ? "south" : "north");
    const isOutX = Math.abs(x) >= HALF;
    const isOutZ = Math.abs(z) >= HALF;
    if ((isOutX && !isSeaX) || (isOutZ && !isSeaZ)) {
      b.isOver = true;
      b.tumble = (this.dice() < 0.5 ? -1 : 1) * (1 + this.dice() * 2);
      this.events.push({
        kind: "over-the-edge",
        thing: o.kind,
        x: clamp(x, -HALF, HALF),
        z: clamp(z, -HALF, HALF),
      });
      return;
    }
    // The sea goes on past the edge; what floats there turns back.
    if (isOutX) {
      o.x = Math.sign(x) * (HALF - 0.1);
      o.vx *= -0.5;
    }
    if (isOutZ) {
      o.z = Math.sign(z) * (HALF - 0.1);
      o.vz *= -0.5;
    }
  }

  private lean(
    b: Body,
    r: number,
    isDown: boolean,
    isIn: boolean,
    isRolling: boolean,
    run: number
  ): void {
    const o = b.thing;
    const f = this.field;
    if (!isDown && !isIn) {
      o.pitch += b.tumble * DT;
      o.yaw += o.spin * DT;
      return;
    }
    b.tumble *= 0.9;
    const speed = Math.hypot(o.vx, o.vz);

    if (isRolling && speed > 0.4) {
      // It turns to face the way it rolls, and goes over and over.
      const way = Math.atan2(o.vx, o.vz);
      o.yaw = turned(o.yaw, way, 3 * DT);
      o.pitch += (speed / Math.max(r, 0.5)) * (isDown ? 1 : 0.3) * DT;
      o.roll = turned(o.roll, 0, 4 * DT);
      return;
    }

    // Spun by the water going faster on one side than on the other.
    if (isIn) {
      const e = indexAt(o.x + r, o.z);
      const w = indexAt(o.x - r, o.z);
      const s = indexAt(o.x, o.z + r);
      const n = indexAt(o.x, o.z - r);
      const curl = (f.vx[s] - f.vx[n] - (f.vz[e] - f.vz[w])) / (4 * r);
      o.spin += (clamp(curl * 1.6, -5, 5) - o.spin) * 1.6 * DT;
    } else {
      o.spin *= 0.93;
    }
    o.yaw += o.spin * DT;

    // It lies along what is under it: the ground, or the top of the water.
    const top = isIn && !isDown ? levelAt : heightAt;
    const sx = (top(f, o.x + r, o.z) - top(f, o.x - r, o.z)) / (2 * r);
    const sz = (top(f, o.x, o.z + r) - top(f, o.x, o.z - r)) / (2 * r);
    const cos = Math.cos(o.yaw);
    const sin = Math.sin(o.yaw);
    const rock = isIn ? Math.min(0.05 + run * 0.035, 0.4) : 0;
    const beat = this.tick * DT * (1.7 + Math.min(run, 6) * 0.25) + o.n * 1.7;
    const pitch =
      -Math.atan(clamp(sx * sin + sz * cos, -1.2, 1.2)) + rock * Math.sin(beat);
    const roll =
      Math.atan(clamp(sx * cos - sz * sin, -1.2, 1.2)) +
      rock * Math.cos(beat * 0.83) +
      (TOPPLES.has(o.kind) ? 1.45 : 0);
    const part = (isDown ? 7 : 4) * DT;
    // What rolls comes to rest as it lies.
    if (!ROLLS.has(o.kind)) o.pitch = turned(o.pitch, pitch, part);
    o.roll = turned(o.roll, roll, part);
  }

  /** Softly off each other. */
  private bump(): void {
    const all = this.bodies;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      if (a.thing.state !== "loose" || a.isOver) continue;
      for (let j = 0; j < all.length; j++) {
        const b = all[j];
        if (i === j || b.thing.state === "gone" || b.isOver) continue;
        const isLoose = b.thing.state === "loose";
        if (isLoose ? j < i : SPANS.has(b.thing.kind)) continue;
        this.touch(a.thing, b.thing, isLoose);
      }
    }
  }

  private touch(a: Thing, b: Thing, isLoose: boolean): void {
    const ka = KINDS[a.kind];
    const kb = KINDS[b.kind];
    const near = (ka.r * a.size + kb.r * b.size) * 0.8;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    if (Math.abs(dx) > near || Math.abs(dz) > near) return;
    if (a.y > b.y + kb.h * b.size || b.y > a.y + ka.h * a.size) return;
    const far = Math.hypot(dx, dz);
    if (far >= near) return;
    const nx = far > 0.01 ? dx / far : 1;
    const nz = far > 0.01 ? dz / far : 0;
    const part = isLoose ? 0.5 : 1;
    // A little at a time, so a toy dropped on a house slides off it.
    const push = Math.min((near - far) * 0.15, 0.12) * part;
    a.x -= nx * push;
    a.z -= nz * push;
    const into = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    const kick = into > 0 ? into * 1.3 * part : 0;
    a.vx -= nx * kick;
    a.vz -= nz * kick;
    if (!isLoose) return;
    b.x += nx * push;
    b.z += nz * push;
    b.vx += nx * kick;
    b.vz += nz * kick;
  }
}
